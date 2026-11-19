from typing import Optional, Dict, Any
from datetime import datetime
from pydantic import BaseModel, Field


class TableCounts(BaseModel):
    products: int = Field(0, description="Number of product records")
    customers: int = Field(0, description="Number of customer records")
    orders: int = Field(0, description="Number of order records")
    shipping: int = Field(0, description="Number of shipping records")
    inventory: int = Field(0, description="Number of inventory records")
    import_logs: int = Field(0, description="Number of import audit log records")


class LastImportInfo(BaseModel):
    id: int
    import_timestamp: datetime
    source_file: str
    status: str
    total_records_imported: int
    execution_time_seconds: float
    details: Optional[Dict[str, Any]] = None


class DataStatusResponse(BaseModel):
    database_connected: bool
    database_file: str
    import_status: str  # 'COMPLETED', 'EMPTY', 'PARTIAL'
    total_records: int
    tables: TableCounts
    last_import: Optional[LastImportInfo] = None
    integrity_status: str  # 'VERIFIED', 'UNINITIALIZED', 'ERROR'
