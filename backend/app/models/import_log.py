from datetime import datetime
from sqlalchemy import Column, Integer, String, Float, DateTime, Text
from backend.app.core.database import Base


class ImportLog(Base):
    """
    SQLAlchemy model for recording ETL ingestion and re-import audit history.
    """
    __tablename__ = "import_logs"

    id = Column(Integer, primary_key=True, autoincrement=True)
    import_timestamp = Column(DateTime, default=datetime.utcnow, nullable=False)
    source_file = Column(String(255), nullable=False)
    status = Column(String(50), nullable=False)  # 'SUCCESS', 'FAILED', 'VERIFIED'
    total_records_imported = Column(Integer, nullable=False)
    details = Column(Text, nullable=False)  # JSON formatted summary
    execution_time_seconds = Column(Float, nullable=False)

    def __repr__(self) -> str:
        return f"<ImportLog(id={self.id}, status='{self.status}', records={self.total_records_imported}, time={self.execution_time_seconds}s)>"
