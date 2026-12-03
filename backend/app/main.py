import os
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.api.v1.chat import router as chat_router
from app.core.config import settings

app = FastAPI(
    title=settings.PROJECT_NAME,
    version=settings.VERSION,
    description="Sovereign AI Studio Orchestration Engine with Gemini 4 Argon"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount API Routers
app.include_router(chat_router, prefix=f"{settings.API_V1_STR}/chat", tags=["Chat"])

@app.get("/health")
def health_check():
    return {
        "status": "healthy",
        "model": "gemini-4-argon",
        "codename": "argon",
        "engine": "Sovereign Quantum Frontier",
        "version": settings.VERSION
    }

if __name__ == "__main__":
    import uvicorn
    port = int(os.getenv("PORT", 8000))
    uvicorn.run("main:app", host="0.0.0.0", port=port, reload=True)
