from sqlalchemy import Column, Integer, String, ForeignKey
from sqlalchemy.orm import relationship
from backend.app.core.database import Base


class Inventory(Base):
    """
    SQLAlchemy model for product inventory, warehouse movement, and stockout alerts.
    Maps to sheet: 'Inventory Management' (750 records).
    """
    __tablename__ = "inventory"

    product_id = Column(Integer, ForeignKey("products.product_id", ondelete="CASCADE"), primary_key=True, index=True)
    product_name = Column(String(150), nullable=False)
    current_stock = Column(Integer, nullable=False)
    reorder_level = Column(Integer, nullable=False)
    stock_in = Column(Integer, nullable=False)
    stock_out = Column(Integer, nullable=False)
    low_stock_alert = Column(String(20), nullable=False, index=True)
    future_inventory_requirement = Column(Integer, nullable=False)

    # Relationships
    product = relationship("Product", back_populates="inventory")

    def __repr__(self) -> str:
        return f"<Inventory(product_id={self.product_id}, stock={self.current_stock}, alert='{self.low_stock_alert}')>"
