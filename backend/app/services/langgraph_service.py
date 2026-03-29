"""Gemini streaming for generation. LangChain ChatGoogleGenerativeAI with astream."""

from collections.abc import AsyncIterator
from uuid import UUID

from langchain_core.messages import HumanMessage
from langchain_google_genai import ChatGoogleGenerativeAI

from app.settings import get_settings


async def stream_tokens(
    prompt: str,
    model: str,
    thread_id: str,
    user_id: UUID,
) -> AsyncIterator[str]:
    """Yield token text chunks for SSE. thread_id reserved for future LangGraph checkpointing."""
    s = get_settings()
    if not s.gemini_api_key:
        return

    llm = ChatGoogleGenerativeAI(
        model=model,
        google_api_key=s.gemini_api_key,
        streaming=True,
        temperature=0.7,
        convert_system_message_to_human=True,
        max_output_tokens=8192,
    )
    messages = [HumanMessage(content=prompt)]
    try:
        async for chunk in llm.astream(messages):
            text = getattr(chunk, "content", None) or str(chunk)
            if text:
                yield text
    except Exception:
        import asyncio

        await asyncio.sleep(1.5)
        async for chunk in llm.astream(messages):
            text = getattr(chunk, "content", None) or str(chunk)
            if text:
                yield text
