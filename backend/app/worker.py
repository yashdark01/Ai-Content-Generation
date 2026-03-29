"""arq worker for async export jobs."""

from uuid import UUID

from app.db.models import ExportJob
from app.db.session import async_session_factory
from app.queue import redis_settings_from_url
from app.services.export_render import render_export
from app.services.minio_service import get_staging_json, put_bytes_output


async def export_job(ctx, job_id_str: str) -> str:
    job_id = UUID(job_id_str)
    async with async_session_factory() as session:
        row = await session.get(ExportJob, job_id)
        if row is None:
            return "missing job"
        row.status = "processing"
        await session.commit()

        try:
            if not row.minio_staging_key:
                raise RuntimeError("No staging key")
            payload = get_staging_json(row.minio_staging_key)
            raw = render_export(row.format, payload)
            out_key = put_bytes_output(job_id, row.format, raw)
            row.minio_output_key = out_key
            row.status = "complete"
            row.error = None
        except Exception as e:
            row.status = "failed"
            row.error = str(e)
        await session.commit()
        return row.status


class WorkerSettings:
    redis_settings = redis_settings_from_url()
    functions = [export_job]
