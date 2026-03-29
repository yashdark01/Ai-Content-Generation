from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    app_name: str = "ai-content-backend"
    debug: bool = False

    postgres_url: str = "postgresql+asyncpg://user:pass@localhost:5432/aidb"
    redis_url: str = "redis://localhost:6379/0"

    jwt_secret: str = "change-me-in-production"
    jwt_algorithm: str = "HS256"
    jwt_expire_minutes: int = 60 * 24

    gemini_api_key: str = ""

    minio_endpoint: str = "localhost:9000"
    minio_access_key: str = "minio"
    minio_secret_key: str = "minio12345"
    minio_secure: bool = False
    minio_bucket_staging: str = "ai-staging"
    minio_bucket_outputs: str = "ai-outputs"

    cors_origins: str = "http://localhost:3000,http://127.0.0.1:3000"

    rate_limit_generate_per_minute: int = 60
    rate_limit_export_per_minute: int = 30

    langchain_tracing_v2: bool = False
    langchain_api_key: str | None = None


@lru_cache
def get_settings() -> Settings:
    return Settings()
