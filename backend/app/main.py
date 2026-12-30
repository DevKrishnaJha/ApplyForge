
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings
from app.database import Base, engine
from app import models
from app.routers import health, interviews, profiles, sessions, insights


@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(bind=engine)
    yield


app = FastAPI(
    title="ApplyForge API",
    description="Backend API for ApplyForge.",
    version="0.2.0",
    lifespan=lifespan,
)


app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.allowed_origins,
    allow_credentials=False,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE"],
    allow_headers=["Authorization", "Content-Type"],
)


app.include_router(health.router)
app.include_router(sessions.router)
app.include_router(profiles.router)
app.include_router(interviews.router)
app.include_router(insights.router)


@app.get("/")
def root():
    return {
        "message": "ApplyForge API is running.",
        "docs": "/docs",
    }
