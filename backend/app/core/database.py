from typing import Generator
from sqlalchemy import create_engine, event, text
from sqlalchemy.engine import Engine
from sqlalchemy.orm import declarative_base, sessionmaker, Session
from backend.app.core.config import settings
from backend.app.core.logging import logger

# Ensure database directory exists
settings.DATA_DB_DIR.mkdir(parents=True, exist_ok=True)

# Create database engine
engine = create_engine(
    settings.DATABASE_URL,
    connect_args={"check_same_thread": False} if "sqlite" in settings.DATABASE_URL else {},
    echo=False,
)

# Enforce SQLite foreign keys
@event.listens_for(Engine, "connect")
def set_sqlite_pragma(dbapi_connection, connection_record):
    if "sqlite" in str(getattr(dbapi_connection, "description", "")) or True:
        try:
            cursor = dbapi_connection.cursor()
            cursor.execute("PRAGMA foreign_keys=ON")
            cursor.close()
        except Exception:
            pass

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()


def get_db() -> Generator[Session, None, None]:
    """
    FastAPI dependency that yields a managed SQLAlchemy database session.
    """
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def init_db(target_engine=None) -> None:
    """
    Initializes database tables and analytical views.
    """
    eng = target_engine or engine
    logger.info("Initializing database schema...")
    Base.metadata.create_all(bind=eng)

    # Create analytical view for purchase history (zero duplication)
    with eng.begin() as conn:
        conn.execute(
            text(
                """
                CREATE VIEW IF NOT EXISTS v_purchase_history AS
                SELECT 
                    o.order_id AS "Order ID",
                    o.order_date AS "Order Date",
                    c.customer_id AS "Customer ID",
                    c.customer_name AS "Buyer Name",
                    p.product_id AS "Product ID",
                    p.product_name AS "Product Name",
                    p.sport_category AS "Sport Category",
                    p.brand AS "Brand",
                    o.quantity AS "Quantity",
                    o.order_amount AS "Order Amount",
                    o.payment_method AS "Payment Method",
                    o.order_status AS "Order Status",
                    c.location AS "Location",
                    c.customer_segment AS "Customer Segment"
                FROM orders o
                JOIN customers c ON o.customer_id = c.customer_id
                JOIN products p ON o.product_id = p.product_id;
                """
            )
        )
    logger.info("Database schema and analytical view created successfully.")
