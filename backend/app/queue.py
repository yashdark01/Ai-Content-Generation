from urllib.parse import urlparse

from arq import create_pool
from arq.connections import ArqRedis, RedisSettings

from app.settings import get_settings

_pool: ArqRedis | None = None


def redis_settings_from_url(url: str | None = None) -> RedisSettings:
    raw = url or get_settings().redis_url
    u = urlparse(raw)
    host = u.hostname or "localhost"
    port = u.port or 6379
    password = u.password
    path = (u.path or "").strip("/")
    database = int(path) if path.isdigit() else 0
    return RedisSettings(host=host, port=port, database=database, password=password)


async def get_arq_pool() -> ArqRedis:
    global _pool
    if _pool is None:
        _pool = await create_pool(redis_settings_from_url())
    return _pool


async def close_arq_pool() -> None:
    global _pool
    if _pool is not None:
        await _pool.close()
        _pool = None


async def enqueue_export_job(job_id: str) -> None:
    pool = await get_arq_pool()
    await pool.enqueue_job("export_job", job_id)
