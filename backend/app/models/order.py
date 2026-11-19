from sqlalchemy import Column, Integer, String, Float, Date, ForeignKey
from sqlalchemy.orm import relationship
from backend.app.core.database import Base


class Order(Base):
    """
    SQLAlchemy model for customer orders and sales transactions.
    Maps to sheet: 'Order & Sales' (750 records).
    """
    __tablename__ = "orders"

    order_id = Column(Integer, primary_key=True, index=True)
    order_date = Column(Date, nullable=False, index=True)
    customer_id = Column(Integer, ForeignKey("customers.customer_id", ondelete="RESTRICT"), nullable=False, index=True)
    product_id = Column(Integer, ForeignKey("products.product_id", ondelete="RESTRICT"), nullable=False, index=True)
    order_amount = Column(Float, nullable=False)
    quantity = Column(Integer, nullable=False)
    payment_method = Column(String(50), nullable=False, index=True)
    order_status = Column(String(50), nullable=False, index=True)

    # Relationships
    customer = relationship("Customer", back_populates="orders")
    product = relationship("Product", back_populates="orders")
    shipping = relationship("Shipping", back_populates="order", uselist=False, cascade="all, delete-orphan")

    def __repr__(self) -> str:
        return f"<Order(id={self.order_id}, date={self.order_date}, amount={self.order_amount}, status='{self.order_status}')>"
