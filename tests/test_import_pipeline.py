import pytest
from sqlalchemy.orm import Session
from sqlalchemy import text
from backend.app.services.import_service import DataImportService
from backend.app.models.import_log import ImportLog


def test_initial_import_pipeline(test_db_session: Session):
    """
    Tests that running the import service on an empty database populates
    exactly 750 records per core table (3,750 records total).
    """
    db = test_db_session
    import_service = DataImportService()

    report = import_service.run_import(db=db, force_reimport=False)

    assert report.status == "SUCCESS"
    assert report.total_records == 3750
    assert report.records_per_table == {
        "products": 750,
        "customers": 750,
        "orders": 750,
        "shipping": 750,
        "inventory": 750,
    }
    assert len(report.errors) == 0

    # Verify import log entry exists
    log_count = db.query(ImportLog).count()
    assert log_count >= 1


def test_idempotent_reimport_behavior(test_db_session: Session):
    """
    Tests that executing import repeatedly without force does not duplicate records
    and safely returns ALREADY_POPULATED.
    """
    db = test_db_session
    import_service = DataImportService()

    # 1st run
    report1 = import_service.run_import(db=db, force_reimport=False)
    assert report1.status == "SUCCESS"
    assert report1.total_records == 3750

    # 2nd run without force
    report2 = import_service.run_import(db=db, force_reimport=False)
    assert report2.status == "ALREADY_POPULATED"
    assert report2.total_records == 3750

    # Ensure no duplicates were created
    counts = import_service.get_table_counts(db)
    assert counts["products"] == 750
    assert counts["customers"] == 750
    assert counts["orders"] == 750
    assert counts["shipping"] == 750
    assert counts["inventory"] == 750


def test_forced_reimport_clean_refresh(test_db_session: Session):
    """
    Tests that running with force_reimport=True cleanly clears and repopulates
    the database without record inflation or dangling foreign keys.
    """
    db = test_db_session
    import_service = DataImportService()

    # 1st run
    report1 = import_service.run_import(db=db, force_reimport=False)
    assert report1.status == "SUCCESS"

    # 2nd run with force_reimport=True
    report2 = import_service.run_import(db=db, force_reimport=True)
    assert report2.status == "SUCCESS"
    assert report2.total_records == 3750

    counts = import_service.get_table_counts(db)
    assert counts["products"] == 750
    assert counts["customers"] == 750
    assert counts["orders"] == 750
    assert counts["shipping"] == 750
    assert counts["inventory"] == 750


def test_purchase_history_view_integrity(test_db_session: Session):
    """
    Verifies that the analytical view v_purchase_history correctly reflects
    all 750 joined records without any data duplication in physical tables.
    """
    db = test_db_session
    import_service = DataImportService()
    import_service.run_import(db=db, force_reimport=False)

    # Query analytical view
    view_count = db.execute(text("SELECT count(*) FROM v_purchase_history")).scalar()
    assert view_count == 750

    # Check sample columns
    sample = db.execute(text("SELECT * FROM v_purchase_history LIMIT 1")).mappings().first()
    assert "Order ID" in sample
    assert "Buyer Name" in sample
    assert "Product Name" in sample
    assert "Order Amount" in sample
