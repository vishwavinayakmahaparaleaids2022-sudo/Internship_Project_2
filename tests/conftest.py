import pytest
from pathlib import Path
from typing import Generator
from sqlalchemy import create_engine, event
from sqlalchemy.engine import Engine
from sqlalchemy.orm import sessionmaker, Session
from sqlalchemy.pool import StaticPool
from fastapi.testclient import TestClient

from backend.app.core.database import Base, get_db, init_db
from backend.app.core.config import settings
from backend.app.main import app
from backend.app.services.import_service import DataImportService


@pytest.fixture(scope="session")
def project_root() -> Path:
    return settings.PROJECT_ROOT


@pytest.fixture(scope="session")
def client_excel_path() -> Path:
    return settings.EXCEL_FILE_PATH


@pytest.fixture(scope="function")
def test_db_session() -> Generator[Session, None, None]:
    """
    Creates an isolated in-memory SQLite database using StaticPool for unit tests.
    """
    test_engine = create_engine(
        "sqlite:///:memory:",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
        echo=False,
    )

    @event.listens_for(test_engine, "connect")
    def set_sqlite_pragma(dbapi_connection, connection_record):
        cursor = dbapi_connection.cursor()
        cursor.execute("PRAGMA foreign_keys=ON")
        cursor.close()

    init_db(target_engine=test_engine)
    TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=test_engine)

    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()
        Base.metadata.drop_all(bind=test_engine)


@pytest.fixture(scope="function")
def populated_test_db(test_db_session: Session) -> Session:
    """
    Provides a test database pre-populated with the actual client dataset.
    """
    import_service = DataImportService()
    report = import_service.run_import(db=test_db_session, force_reimport=True)
    assert report.status == "SUCCESS"
    return test_db_session


@pytest.fixture(scope="function")
def api_client(test_db_session: Session) -> Generator[TestClient, None, None]:
    """
    Provides a TestClient with database session overridden.
    """
    def override_get_db():
        try:
            yield test_db_session
        finally:
            pass

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as client:
        yield client
    app.dependency_overrides.clear()
