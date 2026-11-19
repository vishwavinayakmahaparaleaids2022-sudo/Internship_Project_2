from sqlalchemy import Column, Integer, String, Float, Date, ForeignKey
from sqlalchemy.orm import relationship
from backend.app.core.database import Base


class Shipping(Base):
    """
    SQLAlchemy model for shipping and delivery fulfillment.
    Maps to sheet: 'Shipping & Delivery' (750 records).
    """
    __tablename__ = "shipping"

    order_id = Column(Integer, ForeignKey("orders.order_id", ondelete="CASCADE"), primary_key=True, index=True)
    shipping_method = Column(String(50), nullable=False)
    shipping_cost = Column(Float, nullable=False)
    delivery_location = Column(String(50), nullable=False, index=True)
    expected_delivery_date = Column(Date, nullable=False)
    actual_delivery_date = Column(Date, nullable=False)
    delivery_delay_days = Column(Integer, nullable=False)
    delay_prediction = Column(String(50), nullable=False)

    # Relationships
    order = relationship("Order", back_populates="shipping")

    def __repr__(self) -> str:
        return f"<Shipping(order_id={self.order_id}, method='{self.shipping_method}', delay_days={self.delivery_delay_days})>"
