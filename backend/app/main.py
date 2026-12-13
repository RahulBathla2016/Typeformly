from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .core.config import settings
from .core.db import Base, SessionLocal, engine
from .core.errors import register_handlers
from .routers import forms, public, questions, responses, themes
from .services.bootstrap import ensure_default_user, ensure_presets


@asynccontextmanager
async def lifespan(_: FastAPI):
    Base.metadata.create_all(engine)
    with SessionLocal() as db:
        ensure_default_user(db)
        ensure_presets(db)
    yield


app = FastAPI(title="Formly API", version="0.1.0", lifespan=lifespan)
app.add_middleware(CORSMiddleware, allow_origins=settings.cors_origins, allow_credentials=True,
                   allow_methods=["*"], allow_headers=["*"])
register_handlers(app)

for r in (forms.router, questions.router, responses.router, themes.router, public.router):
    app.include_router(r, prefix="/api/v1")


@app.get("/health", tags=["meta"])
def health():
    return {"status": "ok"}
