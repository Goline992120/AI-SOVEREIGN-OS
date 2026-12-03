from functools import lru_cache
from fastapi import APIRouter, HTTPException
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
from app.services.gemini_argon import GeminiArgonService

router = APIRouter()

@lru_cache(maxsize=1)
def get_gemini_service() -> GeminiArgonService:
    return GeminiArgonService()

class ChatRequest(BaseModel):
    prompt: str
    system_instruction: str = "Bạn là trợ lý AI cao cấp tích hợp trong Sovereign AI Studio."
    temperature: float = 0.7

@router.post("/stream")
async def chat_stream(request: ChatRequest):
    try:
        gemini_service = get_gemini_service()
    except ValueError as err:
        raise HTTPException(status_code=503, detail=str(err))

    async def event_generator():
        async for text_chunk in gemini_service.stream_chat_response(
            contents=[request.prompt],
            system_instruction=request.system_instruction,
            temperature=request.temperature
        ):
            yield f"data: {text_chunk}\n\n"
        yield "data: [DONE]\n\n"

    return StreamingResponse(event_generator(), media_type="text/event-stream")
