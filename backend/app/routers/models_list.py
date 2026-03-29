from fastapi import APIRouter

router = APIRouter(prefix="/api/models", tags=["models"])

MODELS = [
    {"id": "gemini-2.0-flash-exp", "label": "Gemini 2.0 Flash"},
    {"id": "gemini-1.5-pro-latest", "label": "Gemini 1.5 Pro"},
    {"id": "gemini-1.5-flash-latest", "label": "Gemini 1.5 Flash"},
    {"id": "gemini-1.0-pro", "label": "Gemini 1.0 Pro"},
]


@router.get("")
async def list_models() -> list[dict[str, str]]:
    return MODELS
