#!/usr/bin/env python
"""
ETL Ingestion CLI Script
Usage:
    python scripts/ingest_data.py
    python scripts/ingest_data.py --force-reimport
    python scripts/ingest_data.py --verify-only
"""
import sys
import argparse
from pathlib import Path

# Add project root to sys.path
PROJECT_ROOT = Path(__file__).resolve().parent.parent
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

from backend.app.core.logging import logger
from backend.app.core.database import SessionLocal, init_db
from backend.app.services.import_service import DataImportService
from backend.app.services.excel_loader import ExcelDataLoader
from backend.app.services.data_validator import DataValidator


def main():
    parser = argparse.ArgumentParser(
        description="Sports Retail Analytics — Data Ingestion & Integrity Verification CLI"
    )
    parser.add_argument(
        "--force-reimport",
        action="store_true",
        help="Force deletion of existing records and safely re-import fresh data from Excel.",
    )
    parser.add_argument(
        "--verify-only",
        action="store_true",
        help="Only validate the client Excel workbook without modifying the database.",
    )
    parser.add_argument(
        "--excel-path",
        type=str,
        default=None,
        help="Custom path to client Excel workbook (defaults to data/raw/Decathlon_Sports_India.xlsx).",
    )

    args = parser.parse_args()

    print("=" * 70)
    print(" Sports Retail Sales, Inventory & Shipping Analytics — Data Pipeline")
    print("=" * 70)

    if args.verify_only:
        logger.info("Running in VERIFY-ONLY mode...")
        loader = ExcelDataLoader(args.excel_path)
        validator = DataValidator()
        try:
            datasets = loader.load_all_sheets()
            res = validator.validate_all(datasets)
            print("\n" + "=" * 50)
            print(" VALIDATION REPORT")
            print("=" * 50)
            print(f" Status: {'VALID (PASSED)' if res.is_valid else 'INVALID (FAILED)'}")
            print(f" Errors: {len(res.errors)}")
            for err in res.errors:
                print(f"   [ERROR] {err}")
            print(f" Warnings: {len(res.warnings)}")
            for w in res.warnings:
                print(f"   [NOTICE] {w}")
            print("\n Metrics:")
            for k, v in res.metrics.items():
                print(f"   {k}: {v}")
            print("=" * 50)
            sys.exit(0 if res.is_valid else 1)
        except Exception as e:
            logger.error(f"Verification failed: {e}", exc_info=True)
            sys.exit(1)

    # Database ingestion mode
    init_db()
    db = SessionLocal()
    import_service = DataImportService(args.excel_path)

    try:
        report = import_service.run_import(db=db, force_reimport=args.force_reimport)

        print("\n" + "=" * 50)
        print(" DATA INGESTION SUMMARY REPORT")
        print("=" * 50)
        print(f" Source File : {report.source_file}")
        print(f" Import Status: {report.status}")
        print(f" Execution   : {report.execution_time_seconds} seconds")
        print(f" Total Rows  : {report.total_records}")
        print("\n Table Breakdown:")
        for table, count in report.records_per_table.items():
            print(f"   - {table:12} : {count:5} records")
        
        if report.warnings:
            print("\n Data Audit Notices / Warnings:")
            for w in report.warnings:
                print(f"   - {w}")

        if report.errors:
            print("\n Errors Encountered:")
            for err in report.errors:
                print(f"   - [ERROR] {err}")

        print("=" * 50)

        if report.status in ("SUCCESS", "ALREADY_POPULATED"):
            logger.info("Pipeline execution completed successfully.")
            sys.exit(0)
        else:
            logger.error("Pipeline execution failed.")
            sys.exit(1)

    finally:
        db.close()


if __name__ == "__main__":
    main()
