import json
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import text, desc

from backend.app.core.database import get_db
from backend.app.core.config import settings
from backend.app.models.product import Product
from backend.app.models.customer import Customer
from backend.app.models.order import Order
from backend.app.models.shipping import Shipping
from backend.app.models.inventory import Inventory
from backend.app.models.import_log import ImportLog
from backend.app.schemas.data_status import DataStatusResponse, TableCounts, LastImportInfo

router = APIRouter(tags=["Data Status"])


@router.get("/data-status", response_model=DataStatusResponse)
def get_data_status(db: Session = Depends(get_db)) -> DataStatusResponse:
    """
    Returns actual database table counts, import history, and data integrity status.
    """
    db_connected = False
    try:
        db.execute(text("SELECT 1"))
        db_connected = True
    except Exception:
        db_connected = False

    counts = TableCounts(
        products=db.query(Product).count() if db_connected else 0,
        customers=db.query(Customer).count() if db_connected else 0,
        orders=db.query(Order).count() if db_connected else 0,
        shipping=db.query(Shipping).count() if db_connected else 0,
        inventory=db.query(Inventory).count() if db_connected else 0,
        import_logs=db.query(ImportLog).count() if db_connected else 0,
    )

    total_core_records = (
        counts.products + counts.customers + counts.orders + counts.shipping + counts.inventory
    )

    # Determine import status
    if total_core_records == 0:
        import_status = "EMPTY"
        integrity_status = "UNINITIALIZED"
    elif (
        counts.products == 750
        and counts.customers == 750
        and counts.orders == 750
        and counts.shipping == 750
        and counts.inventory == 750
    ):
        import_status = "COMPLETED"
        integrity_status = "VERIFIED"
    else:
        import_status = "PARTIAL"
        integrity_status = "INCOMPLETE"

    # Fetch last import log
    last_log = (
        db.query(ImportLog).order_by(desc(ImportLog.id)).first() if db_connected else None
    )
    last_import_info = None
    if last_log:
        details_dict = None
        try:
            details_dict = json.loads(last_log.details)
        except Exception:
            details_dict = {}

        last_import_info = LastImportInfo(
            id=last_log.id,
            import_timestamp=last_log.import_timestamp,
            source_file=last_log.source_file,
            status=last_log.status,
            total_records_imported=last_log.total_records_imported,
            execution_time_seconds=last_log.execution_time_seconds,
            details=details_dict,
        )

    return DataStatusResponse(
        database_connected=db_connected,
        database_file=str(settings.DB_FILE_PATH.resolve()),
        import_status=import_status,
        total_records=total_core_records,
        tables=counts,
        last_import=last_import_info,
        integrity_status=integrity_status,
    )
