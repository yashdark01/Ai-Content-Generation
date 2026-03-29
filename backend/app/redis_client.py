from redis.asyncio import Redis

_redis: Redis | None = None


def get_redis() -> Redis | None:
    return _redis


async def init_redis(url: str) -> Redis:
    global _redis
    _redis = Redis.from_url(url, decode_responses=False)
    return _redis


async def close_redis() -> None:
    global _redis
    if _redis is not None:
        await _redis.aclose()
        _redis = None
