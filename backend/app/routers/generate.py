import json
from typing import Annotated

from fastapi import APIRouter, Depends, Query
from fastapi.responses import StreamingResponse

from app.db.models import User
from app.middleware.auth import get_current_user
from app.middleware.rate_limit import rate_limit_generate
from app.schemas.generate import GenerateBody
from app.services.langgraph_service import stream_tokens

router = APIRouter(prefix="/api", tags=["generate"])

SSE_HEADERS = {
    "Cache-Control": "no-cache, no-transform",
    "Connection": "keep-alive",
    "X-Accel-Buffering": "no",
}


def _sse_stream(
    prompt: str,
    model: str,
    thread_id: str,
    user: User,
) -> StreamingResponse:
    async def gen():
        try:
            async for token in stream_tokens(prompt, model, thread_id, user.id):
                line = json.dumps({"token": token, "done": False})
                yield f"data: {line}\n\n"
            yield f"data: {json.dumps({'done': True})}\n\n"
        except Exception as e:
            yield f"data: {json.dumps({'error': str(e), 'done': True})}\n\n"

    return StreamingResponse(
        gen(),
        media_type="text/event-stream; charset=utf-8",
        headers=SSE_HEADERS,
    )


@router.get("/generate")
async def generate_get(
    prompt: Annotated[str, Query(min_length=1)],
    model: Annotated[str, Query(min_length=1)],
    thread_id: Annotated[str, Query(min_length=1)],
    user: User = Depends(get_current_user),
    _: None = Depends(rate_limit_generate),
) -> StreamingResponse:
    return _sse_stream(prompt, model, thread_id, user)


@router.post("/generate")
async def generate_post(
    body: GenerateBody,
    user: User = Depends(get_current_user),
    _: None = Depends(rate_limit_generate),
) -> StreamingResponse:
    return _sse_stream(body.prompt, body.model, body.thread_id, user)
