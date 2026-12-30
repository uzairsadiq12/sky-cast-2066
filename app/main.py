from contextlib import asynccontextmanager
from pathlib import Path
from fastapi import FastAPI
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from .api.routes import router
from .database import init_db

@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db()
    yield

app = FastAPI(title="SKYCAST 2066", description="AI Weather Intelligence & Radar Platform",
              version="1.0.0", lifespan=lifespan)
BASE = Path(__file__).resolve().parent
app.mount("/static", StaticFiles(directory=BASE / "static"), name="static")
app.include_router(router)

@app.get("/", include_in_schema=False)
def home():
    return FileResponse(BASE / "static" / "index.html")
