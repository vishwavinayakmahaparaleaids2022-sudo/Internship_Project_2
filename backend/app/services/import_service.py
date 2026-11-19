import time
import json
from dataclasses import dataclass, field
from typing import Dict, List, Any
from pathlib import Path
from sqlalchemy.orm import Session
from sqlalchemy import text, delete

from backend.app.core.config import settings
from backend.app.core.logging import logger
from backend.app.core.database import init_db
from backend.app.models.product import Product
from backend.app.models.customer import Customer
from backend.app.models.order import Order
from backend.app.models.shipping import Shipping
from backend.app.models.inventory import Inventory
from backend.app.models.import_log import ImportLog
from backend.app.services.excel_loader import ExcelDataLoader
from backend.app.services.data_validator import DataValidator, ValidationResult


@dataclass
class ImportReport:
    """
    Summary report returned by the ingestion service.
    """
    status: str  # 'SUCCESS', 'ALREADY_POPULATED', 'FAILED'
    source_file: str
    total_records: int = 0
    records_per_table: Dict[str, int] = field(default_factory=dict)
    execution_time_seconds: float = 0.0
    errors: List[str] = field(default_factory=list)
    warnings: List[str] = field(default_factory=list)
    validation_metrics: Dict[str, Any] = field(default_factory=dict)


class DataImportService:
    """
    Orchestrates the end-to-end data ingestion pipeline:
    Loads Excel sheets -> Validates data integrity -> Transactionally stores in SQLite.
    Supports idempotent execution and safe re-importing without data corruption.
    """

    def __init__(self, excel_path: Path | str | None = None):
        self.excel_path = Path(excel_path) if excel_path else settings.EXCEL_FILE_PATH
        self.loader = ExcelDataLoader(self.excel_path)
        self.validator = DataValidator()

    def run_import(self, db: Session, force_reimport: bool = False) -> ImportReport:
        """
        Executes the import pipeline with transaction isolation and audit logging.
        """
        start_time = time.time()
        report = ImportReport(
            status="PENDING",
            source_file=str(self.excel_path.resolve()),
        )

        try:
            # 1. Initialize schema and views on the active bind
            init_db(target_engine=db.get_bind())

            # 2. Check if database is already populated
            existing_counts = self.get_table_counts(db)
            total_existing = sum(existing_counts.values())

            if total_existing > 0 and not force_reimport:
                elapsed = time.time() - start_time
                report.status = "ALREADY_POPULATED"
                report.total_records = total_existing
                report.records_per_table = existing_counts
                report.execution_time_seconds = round(elapsed, 4)
                report.warnings.append(
                    "Database is already populated. Set force_reimport=True to safely overwrite."
                )
                logger.info(
                    f"Import skipped: Database already contains {total_existing} records across tables: {existing_counts}. "
                    "Use force_reimport=True to refresh."
                )
                return report

            # 3. Load sheets from Excel workbook
            datasets = self.loader.load_all_sheets()

            # 4. Validate datasets
            val_result: ValidationResult = self.validator.validate_all(datasets)
            report.warnings.extend(val_result.warnings)
            report.validation_metrics = val_result.metrics

            if not val_result.is_valid:
                report.status = "FAILED"
                report.errors.extend(val_result.errors)
                self._record_import_log(db, report, start_time)
                return report

            # 5. Transactional Ingestion
            logger.info("Beginning transactional insertion into SQLite...")
            df_prod = datasets["products"]
            df_cust = datasets["customers"]
            df_orders = datasets["orders"]
            df_ship = datasets["shipping"]
            df_inv = datasets["inventory"]

            # Clear existing records in reverse foreign-key order
            db.execute(delete(Shipping))
            db.execute(delete(Inventory))
            db.execute(delete(Order))
            db.execute(delete(Customer))
            db.execute(delete(Product))
            db.flush()

            # Insert Products (Parent)
            prod_records = [Product(**row) for row in df_prod.to_dict(orient="records")]
            db.bulk_save_objects(prod_records)
            db.flush()

            # Insert Customers (Parent)
            cust_records = [Customer(**row) for row in df_cust.to_dict(orient="records")]
            db.bulk_save_objects(cust_records)
            db.flush()

            # Insert Orders (Child of Products & Customers)
            order_records = [Order(**row) for row in df_orders.to_dict(orient="records")]
            db.bulk_save_objects(order_records)
            db.flush()

            # Insert Shipping (Child of Orders)
            ship_records = [Shipping(**row) for row in df_ship.to_dict(orient="records")]
            db.bulk_save_objects(ship_records)
            db.flush()

            # Insert Inventory (Child of Products)
            inv_records = [Inventory(**row) for row in df_inv.to_dict(orient="records")]
            db.bulk_save_objects(inv_records)
            db.flush()

            # Commit transaction
            db.commit()

            # Verify table counts post-import
            new_counts = self.get_table_counts(db)
            total_imported = sum(new_counts.values())

            elapsed = time.time() - start_time
            report.status = "SUCCESS"
            report.total_records = total_imported
            report.records_per_table = new_counts
            report.execution_time_seconds = round(elapsed, 4)

            # Record success in import logs
            self._record_import_log(db, report, start_time)

            logger.info(
                f"Data import completed successfully in {report.execution_time_seconds}s. "
                f"Imported {total_imported} records: {new_counts}"
            )
            return report

        except Exception as exc:
            db.rollback()
            elapsed = time.time() - start_time
            report.status = "FAILED"
            report.errors.append(str(exc))
            report.execution_time_seconds = round(elapsed, 4)
            logger.error(f"Data import failed: {exc}", exc_info=True)
            try:
                self._record_import_log(db, report, start_time)
            except Exception as log_exc:
                logger.error(f"Failed to write error to import log: {log_exc}")
            return report

    def get_table_counts(self, db: Session) -> Dict[str, int]:
        """
        Returns a dictionary of record counts for each entity table in the database.
        """
        counts = {
            "products": db.query(Product).count(),
            "customers": db.query(Customer).count(),
            "orders": db.query(Order).count(),
            "shipping": db.query(Shipping).count(),
            "inventory": db.query(Inventory).count(),
        }
        return counts

    def _record_import_log(self, db: Session, report: ImportReport, start_time: float) -> None:
        """
        Persists an audit entry into import_logs table.
        """
        try:
            log_entry = ImportLog(
                source_file=report.source_file,
                status=report.status,
                total_records_imported=report.total_records,
                details=json.dumps({
                    "records_per_table": report.records_per_table,
                    "errors": report.errors,
                    "warnings": report.warnings,
                    "validation_metrics": report.validation_metrics,
                }),
                execution_time_seconds=report.execution_time_seconds,
            )
            db.add(log_entry)
            db.commit()
        except Exception as e:
            db.rollback()
            logger.warning(f"Could not record import audit entry: {e}")
