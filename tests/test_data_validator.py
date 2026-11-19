import pytest
from pathlib import Path
import datetime
from backend.app.services.excel_loader import ExcelDataLoader
from backend.app.services.data_validator import DataValidator, ValidationResult


def test_validator_passes_on_client_dataset(client_excel_path: Path):
    """
    Verifies that the validator passes cleanly with 0 errors on the client dataset.
    """
    loader = ExcelDataLoader(client_excel_path)
    datasets = loader.load_all_sheets()

    validator = DataValidator()
    result: ValidationResult = validator.validate_all(datasets)

    assert result.is_valid is True
    assert len(result.errors) == 0
    assert result.metrics["products_count"] == 750
    assert result.metrics["customers_count"] == 750
    assert result.metrics["orders_count"] == 750
    assert result.metrics["shipping_count"] == 750
    assert result.metrics["inventory_count"] == 750
    assert result.metrics["total_gross_sales"] == 14519959.0
    assert result.metrics["order_amount_matches_price_times_qty"] is True


def test_validator_detects_duplicate_primary_keys(client_excel_path: Path):
    """
    Verifies that duplicated primary keys are caught.
    """
    loader = ExcelDataLoader(client_excel_path)
    datasets = loader.load_all_sheets()

    # Corrupt data by duplicating the first product row
    datasets["products"] = datasets["products"].copy()
    datasets["products"].iloc[1, datasets["products"].columns.get_loc("product_id")] = datasets["products"].iloc[0]["product_id"]

    validator = DataValidator()
    result = validator.validate_all(datasets)

    assert result.is_valid is False
    assert any("Duplicate product_id" in err for err in result.errors)


def test_validator_detects_broken_foreign_keys(client_excel_path: Path):
    """
    Verifies that an order referencing a non-existent customer is flagged.
    """
    loader = ExcelDataLoader(client_excel_path)
    datasets = loader.load_all_sheets()

    # Point an order to a phantom customer ID
    datasets["orders"] = datasets["orders"].copy()
    datasets["orders"].iloc[0, datasets["orders"].columns.get_loc("customer_id")] = 999999

    validator = DataValidator()
    result = validator.validate_all(datasets)

    assert result.is_valid is False
    assert any("Referential integrity failure: Orders reference non-existent customers" in err for err in result.errors)


def test_validator_detects_negative_numeric_bounds(client_excel_path: Path):
    """
    Verifies that negative prices or quantities are flagged as errors.
    """
    loader = ExcelDataLoader(client_excel_path)
    datasets = loader.load_all_sheets()

    datasets["products"] = datasets["products"].copy()
    datasets["products"].iloc[0, datasets["products"].columns.get_loc("price")] = -50.0

    validator = DataValidator()
    result = validator.validate_all(datasets)

    assert result.is_valid is False
    assert any("price <= 0" in err for err in result.errors)


def test_validator_detects_delivery_before_order_date(client_excel_path: Path):
    """
    Verifies that actual delivery date occurring before order date is flagged as an error.
    """
    loader = ExcelDataLoader(client_excel_path)
    datasets = loader.load_all_sheets()

    # Corrupt shipping date to be before order date
    datasets["shipping"] = datasets["shipping"].copy()
    datasets["shipping"].iloc[0, datasets["shipping"].columns.get_loc("actual_delivery_date")] = datetime.date(2025, 1, 1)

    validator = DataValidator()
    result = validator.validate_all(datasets)

    assert result.is_valid is False
    assert any("actual_delivery_date < order_date" in err for err in result.errors)
