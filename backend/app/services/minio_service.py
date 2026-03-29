import io
import json
from datetime import timedelta
from uuid import UUID

from minio import Minio
from minio.error import S3Error

from app.settings import get_settings


def _client() -> Minio:
    s = get_settings()
    return Minio(
        s.minio_endpoint,
        access_key=s.minio_access_key,
        secret_key=s.minio_secret_key,
        secure=s.minio_secure,
    )


def ensure_buckets() -> None:
    s = get_settings()
    c = _client()
    for bucket in (s.minio_bucket_staging, s.minio_bucket_outputs):
        if not c.bucket_exists(bucket):
            c.make_bucket(bucket)


def put_json_staging(job_id: UUID, data: dict) -> str:
    s = get_settings()
    key = f"jobs/{job_id}/payload.json"
    raw = json.dumps(data).encode("utf-8")
    _client().put_object(
        s.minio_bucket_staging,
        key,
        io.BytesIO(raw),
        length=len(raw),
        content_type="application/json",
    )
    return key


def presigned_get_output(object_key: str, expires: timedelta | None = None) -> str:
    s = get_settings()
    exp = expires or timedelta(minutes=15)
    return _client().presigned_get_object(s.minio_bucket_outputs, object_key, expires=exp)


def put_bytes_output(job_id: UUID, fmt: str, data: bytes) -> str:
    s = get_settings()
    key = f"jobs/{job_id}/report.{fmt}"
    ct = {
        "pdf": "application/pdf",
        "docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "csv": "text/csv",
    }.get(fmt, "application/octet-stream")
    _client().put_object(
        s.minio_bucket_outputs,
        key,
        io.BytesIO(data),
        length=len(data),
        content_type=ct,
    )
    return key


def get_staging_json(key: str) -> dict:
    s = get_settings()
    try:
        obj = _client().get_object(s.minio_bucket_staging, key)
        return json.loads(obj.read().decode("utf-8"))
    except S3Error as e:
        raise RuntimeError(f"MinIO get failed: {e}") from e
