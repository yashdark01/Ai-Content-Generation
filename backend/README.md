# Backend (FastAPI)

Python 3.14+ (see `.python-version`).

## Install uv (once)

See https://docs.astral.sh/uv/getting-started/installation/ — e.g. `curl -LsSf https://astral.sh/uv/install.sh | sh`

## Setup with uv and `.venv`

From this directory, create an environment **named `.venv`** and install dependencies:

```bash
cd backend
uv venv .venv
uv sync --all-extras
```

Activate when you need a normal shell (optional; `uv run` does not require it):

```bash
source .venv/bin/activate    # Windows: .venv\Scripts\activate
```

If you omit `uv venv .venv`, `uv sync` will still create a virtualenv in `.venv` by default in the project folder.

Run the API (uses `.venv` automatically):

```bash
uv run uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

Lockfile (commit `uv.lock` after changes to dependencies):

```bash
uv lock
```

## Environment

Copy `.env.example` to `.env` and set secrets (see file).

## First user (local)

With Postgres reachable and migrations applied (`uv run alembic upgrade head`):

```bash
uv run python scripts/seed_user.py
```

Defaults: `demo@example.com` / `demo-password-change-me` (override with `SEED_EMAIL` / `SEED_PASSWORD`).

## Docker (repo root)

From the repository root, Postgres, Redis, MinIO, API, and worker:

```bash
docker compose up --build
```

API: `http://localhost:8000`. Apply migrations run automatically in the `backend` container entrypoint.
