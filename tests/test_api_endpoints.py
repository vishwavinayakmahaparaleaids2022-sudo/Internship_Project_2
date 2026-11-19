import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session
from backend.app.services.import_service import DataImportService


def test_api_health_endpoint(api_client: TestClient):
    """
    Tests GET /api/v1/health returns 200 and healthy connectivity status.
    """
    response = api_client.get("/api/v1/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "healthy"
    assert data["app"] == "Sports Retail Analytics API"
    assert data["database"]["connected"] is True
    assert data["database"]["type"] == "sqlite"


def test_api_data_status_empty_db(api_client: TestClient):
    """
    Tests GET /api/v1/data-status before import reports EMPTY status.
    """
    response = api_client.get("/api/v1/data-status")
    assert response.status_code == 200
    data = response.json()
    assert data["database_connected"] is True
    assert data["import_status"] == "EMPTY"
    assert data["total_records"] == 0
    assert data["integrity_status"] == "UNINITIALIZED"


def test_api_data_status_populated_db(api_client: TestClient, test_db_session: Session):
    """
    Tests GET /api/v1/data-status after import returns COMPLETED and exact table counts.
    """
    # Populate the session
    import_service = DataImportService()
    import_service.run_import(db=test_db_session, force_reimport=True)

    response = api_client.get("/api/v1/data-status")
    assert response.status_code == 200
    data = response.json()
    assert data["database_connected"] is True
    assert data["import_status"] == "COMPLETED"
    assert data["total_records"] == 3750
    assert data["tables"]["products"] == 750
    assert data["tables"]["customers"] == 750
    assert data["tables"]["orders"] == 750
    assert data["tables"]["shipping"] == 750
    assert data["tables"]["inventory"] == 750
    assert data["integrity_status"] == "VERIFIED"
    assert data["last_import"] is not None
    assert data["last_import"]["status"] == "SUCCESS"
