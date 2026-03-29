import uuid

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.models import ExportJob, User
from app.db.session import get_db
from app.middleware.auth import get_current_user
from app.schemas.export import JobStatusResponse
from app.services.minio_service import presigned_get_output

router = APIRouter(prefix="/api/status", tags=["status"])


@router.get("/{job_id}", response_model=JobStatusResponse)
async def get_job_status(
    job_id: str,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
) -> JobStatusResponse:
    try:
        jid = uuid.UUID(job_id)
    except ValueError as e:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Invalid job id") from e

    row = await db.get(ExportJob, jid)
    if row is None or row.user_id != user.id:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Job not found")

    download_url = None
    if row.status in ("complete", "completed") and row.minio_output_key:
        download_url = presigned_get_output(row.minio_output_key)

    return JobStatusResponse(
        status=row.status,
        output_key=row.minio_output_key,
        download_url=download_url,
        error=row.error,
    )
