from collections.abc import AsyncIterator, Callable
from contextlib import AbstractAsyncContextManager, asynccontextmanager

from fastapi import FastAPI, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from prometheus_fastapi_instrumentator import Instrumentator
from sqlalchemy import text

from app.db.session import async_session_factory
from app.queue import close_arq_pool, get_arq_pool
from app.redis_client import close_redis, init_redis
from app.routers import auth, export, generate, models_list, reports
from app.routers import status as status_router
from app.services.minio_service import ensure_buckets
from app.settings import get_settings

LifespanFactory = Callable[[FastAPI], AbstractAsyncContextManager[None]]


@asynccontextmanager
async def lifespan(_app: FastAPI) -> AsyncIterator[None]:
    s = get_settings()
    await init_redis(s.redis_url)
    await get_arq_pool()
    try:
        ensure_buckets()
    except Exception:
        pass
    yield
    await close_arq_pool()
    await close_redis()


@asynccontextmanager
async def noop_lifespan(_app: FastAPI) -> AsyncIterator[None]:
    """No Redis/DB warmup — for tests."""
    yield


def create_app(lifespan_factory: LifespanFactory | None = None) -> FastAPI:
    s = get_settings()
    lf: LifespanFactory = lifespan_factory or lifespan
    app = FastAPI(title=s.app_name, lifespan=lf)

    origins = [o.strip() for o in s.cors_origins.split(",") if o.strip()]
    app.add_middleware(
        CORSMiddleware,
        allow_origins=origins or ["*"],
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    app.include_router(auth.router)
    app.include_router(reports.router)
    app.include_router(models_list.router)
    app.include_router(generate.router)
    app.include_router(export.router)
    app.include_router(status_router.router)

    Instrumentator().instrument(app).expose(app, endpoint="/metrics", include_in_schema=False)

    @app.get("/health")
    async def health() -> dict[str, str]:
        return {"status": "ok"}

    @app.get("/ready")
    async def ready() -> dict[str, str]:
        async with async_session_factory() as session:
            await session.execute(text("SELECT 1"))
        from app.redis_client import get_redis

        r = get_redis()
        if r is None:
            raise HTTPException(status.HTTP_503_SERVICE_UNAVAILABLE, "Redis not connected")
        await r.ping()
        return {"status": "ready"}

    return app


app = create_app()
