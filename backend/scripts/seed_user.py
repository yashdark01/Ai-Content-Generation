"""Create a demo user if missing. Run: uv run python scripts/seed_user.py"""

import asyncio
import os
import sys

# Allow `uv run python scripts/seed_user.py` from backend/
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from sqlalchemy import select

from app.db.models import User
from app.db.session import async_session_factory
from app.middleware.auth import hash_password


async def main() -> None:
    email = os.environ.get("SEED_EMAIL", "demo@example.com")
    password = os.environ.get("SEED_PASSWORD", "demo-password-change-me")

    async with async_session_factory() as session:
        r = await session.execute(select(User).where(User.email == email))
        if r.scalar_one_or_none() is not None:
            print(f"User already exists: {email}")
            return
        u = User(email=email, hashed_password=hash_password(password))
        session.add(u)
        await session.commit()
        print(f"Created user {email} (set SEED_EMAIL / SEED_PASSWORD to override)")


if __name__ == "__main__":
    asyncio.run(main())
