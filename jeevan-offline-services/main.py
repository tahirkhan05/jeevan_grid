from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager
from database import init_db, close_db
from routers.patients import router as patients_router
from routers.cases import router as cases_router
from routers.session import router as session_router
from routers.sync import router as sync_router
from routers.chat import router as chat_router
from config import settings

@asynccontextmanager
async def lifespan(app: FastAPI):
    await init_db()
    yield
    await close_db()

app = FastAPI(
    title=settings.app_name,
    description="Offline-first rural healthcare screening system. "
                "Screening only — not a diagnostic tool.",
    version=settings.app_version,
    lifespan=lifespan,
)

# CORS — allow the frontend dev server and any local origin
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(patients_router)
app.include_router(cases_router)
app.include_router(session_router)
app.include_router(sync_router)
app.include_router(chat_router)

@app.get("/")
async def root():
    return {
        "status": "Jeevan Offline Services running",
        "version": settings.app_version,
        "disclaimer": (
            "This is a screening tool only. It does not diagnose or prescribe. "
            "All findings must be validated by a qualified medical professional."
        ),
    }

@app.get("/health")
async def health():
    return {"status": "ok"}

@app.get("/modules")
async def list_modules():
    from modules.registry import MODULE_MENU
    return {k: {"id": v[0], "name": v[1]} for k, v in MODULE_MENU.items()}
