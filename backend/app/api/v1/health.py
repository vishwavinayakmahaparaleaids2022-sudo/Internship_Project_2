from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import text

from backend.app.core.database import get_db
from backend.app.core.config import settings
from backend.app.schemas.health import HealthResponse, DatabaseStatus

router = APIRouter(tags=["Health"])


@router.get("/health", response_model=HealthResponse)
def get_health(db: Session = Depends(get_db)) -> HealthResponse:
    """
    Health check endpoint returning system status and database connectivity.
    """
    db_connected = False
    try:
        db.execute(text("SELECT 1"))
        db_connected = True
    except Exception:
        db_connected = False

    return HealthResponse(
        status="healthy" if db_connected else "degraded",
        app=settings.APP_NAME,
        version=settings.APP_VERSION,
        database=DatabaseStatus(
            connected=db_connected,
            type="sqlite",
            file_path=str(settings.DB_FILE_PATH.resolve()),
        ),
    )
