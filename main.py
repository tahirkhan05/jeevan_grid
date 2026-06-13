from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from contextlib import asynccontextmanager
from database import connect_db, close_db
from services.websocket_manager import WebSocketManager
from services import orchestrator
from webhooks.twilio_webhook import router as twilio_router
from webhooks.elevenlabs_webhook import router as elevenlabs_router
from routers.cases import router as cases_router
from routers.hospitals import router as hospitals_router
from routers.ambulances import router as ambulances_router
from routers.location import router as location_router

ws_manager = WebSocketManager()

@asynccontextmanager
async def lifespan(app: FastAPI):
    await connect_db()
    orchestrator.ws_manager = ws_manager
    yield
    await close_db()

app = FastAPI(
    title="Jeevan Grid API",
    description="AI Healthcare Voice Agent Backend",
    version="1.0.0",
    lifespan=lifespan,
)

# Routers
app.include_router(twilio_router)
app.include_router(elevenlabs_router)
app.include_router(cases_router)
app.include_router(hospitals_router)
app.include_router(ambulances_router)
app.include_router(location_router)

@app.websocket("/ws/dashboard")
async def dashboard_ws(websocket: WebSocket):
    await ws_manager.connect(websocket)
    try:
        while True:
            await websocket.receive_text()  # keep alive
    except WebSocketDisconnect:
        ws_manager.disconnect(websocket)

@app.get("/")
async def root():
    return {"status": "Jeevan Grid is running", "version": "1.0.0"}

@app.get("/health")
async def health():
    return {"status": "ok"}
