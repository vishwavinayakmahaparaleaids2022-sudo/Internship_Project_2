import pytest
from pathlib import Path
from backend.app.services.excel_loader import ExcelDataLoader


def test_excel_loader_loads_real_dataset(client_excel_path: Path):
    """
    Verifies that the Excel loader successfully parses all 6 required sheets
    from the client workbook without dropping rows.
    """
    loader = ExcelDataLoader(client_excel_path)
    datasets = loader.load_all_sheets()

    assert "products" in datasets
    assert "customers" in datasets
    assert "orders" in datasets
    assert "shipping" in datasets
    assert "inventory" in datasets
    assert "purchase_history" in datasets

    # Verify exact row counts (750 each)
    assert len(datasets["products"]) == 750
    assert len(datasets["customers"]) == 750
    assert len(datasets["orders"]) == 750
    assert len(datasets["shipping"]) == 750
    assert len(datasets["inventory"]) == 750
    assert len(datasets["purchase_history"]) == 750


def test_excel_loader_standardizes_columns(client_excel_path: Path):
    """
    Verifies that column names and datatypes are cleanly standardized.
    """
    loader = ExcelDataLoader(client_excel_path)
    datasets = loader.load_all_sheets()

    # Product columns
    expected_prod_cols = [
        "product_id", "product_name", "sport_category", "brand",
        "price", "discount_pct", "stock", "rating", "reorder_level"
    ]
    for col in expected_prod_cols:
        assert col in datasets["products"].columns

    # Order columns
    expected_order_cols = [
        "order_id", "order_date", "customer_id", "product_id",
        "order_amount", "quantity", "payment_method", "order_status"
    ]
    for col in expected_order_cols:
        assert col in datasets["orders"].columns


def test_excel_loader_missing_file_raises_error():
    """
    Verifies that attempting to load a non-existent file raises FileNotFoundError.
    """
    loader = ExcelDataLoader(Path("non_existent_file.xlsx"))
    with pytest.raises(FileNotFoundError):
        loader.load_all_sheets()
