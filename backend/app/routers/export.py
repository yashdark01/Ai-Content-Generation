import uuid

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.models import ExportJob, Report, User
from app.db.session import get_db
from app.middleware.auth import get_current_user
from app.middleware.rate_limit import rate_limit_export
from app.queue import enqueue_export_job
from app.schemas.export import ExportRequest, ExportResponse
from app.services.minio_service import put_json_staging

router = APIRouter(prefix="/api", tags=["export"])


@router.post("/export", response_model=ExportResponse, status_code=status.HTTP_202_ACCEPTED)
async def create_export(
    body: ExportRequest,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
    _: None = Depends(rate_limit_export),
) -> ExportResponse:
    try:
        rid = uuid.UUID(body.report_id)
    except ValueError as e:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Invalid report_id") from e

    report = await db.get(Report, rid)
    if report is None or report.user_id != user.id:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Report not found")

    job = ExportJob(
        user_id=user.id,
        report_id=rid,
        format=body.format,
        status="pending",
    )
    db.add(job)
    await db.flush()

    payload = {"title": report.title, "body": report.body, "report_id": str(report.id)}
    key = put_json_staging(job.id, payload)
    job.minio_staging_key = key
    await db.commit()
    await db.refresh(job)

    await enqueue_export_job(str(job.id))

    return ExportResponse(job_id=str(job.id))
