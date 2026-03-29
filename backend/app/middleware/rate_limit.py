"""Redis token-bucket style rate limiting per user id."""

from fastapi import Depends, HTTPException, status

from app.db.models import User
from app.middleware.auth import get_current_user
from app.redis_client import get_redis
from app.settings import get_settings

RATE_LIMIT_SCRIPT = """
local key = KEYS[1]
local limit = tonumber(ARGV[1])
local window = tonumber(ARGV[2])
local cur = redis.call('INCR', key)
if cur == 1 then redis.call('EXPIRE', key, window) end
if cur > limit then return 0 end
return 1
"""


async def rate_limit_generate(
    user: User = Depends(get_current_user),
) -> None:
    s = get_settings()
    await _check_limit(
        f"rl:gen:{user.id}",
        s.rate_limit_generate_per_minute,
        60,
    )


async def rate_limit_export(
    user: User = Depends(get_current_user),
) -> None:
    s = get_settings()
    await _check_limit(
        f"rl:export:{user.id}",
        s.rate_limit_export_per_minute,
        60,
    )


async def _check_limit(key: str, limit: int, window_seconds: int) -> None:
    r = get_redis()
    if r is None:
        return
    allowed = await r.eval(RATE_LIMIT_SCRIPT, 1, key, str(limit), str(window_seconds))
    if allowed == 0:
        raise HTTPException(
            status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Rate limit exceeded",
        )
