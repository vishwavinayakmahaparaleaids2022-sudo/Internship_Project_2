import sys
from pathlib import Path

# Ensure project root is in sys.path regardless of current working directory
_PROJECT_ROOT = Path(__file__).resolve().parent.parent.parent
if str(_PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(_PROJECT_ROOT))

from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from backend.app.core.config import settings
from backend.app.core.database import init_db
from backend.app.api.v1.router import api_router


@asynccontextmanager
async def lifespan(app: FastAPI):
    """
    Application lifespan manager: runs database schema initialization on startup.
    """
    init_db()
    yield


def create_application() -> FastAPI:
    """
    Application factory for the Sports Retail Analytics API.
    """
    app = FastAPI(
        title=settings.APP_NAME,
        version=settings.APP_VERSION,
        description=(
            "Sports Retail Sales, Inventory, Shipping & Machine Learning Prediction System. "
            "Phase 1: Data Engineering, Relational Normalization, and Integrity Verification."
        ),
        docs_url="/docs",
        redoc_url="/redoc",
        openapi_url="/openapi.json",
        lifespan=lifespan,
    )

    # Cross-Origin Resource Sharing
    app.add_middleware(
        CORSMiddleware,
        allow_origins=["*"],
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    # Mount v1 API
    app.include_router(api_router, prefix=settings.API_V1_STR)

    return app


app = create_application()
