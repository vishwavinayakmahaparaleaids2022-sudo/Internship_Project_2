from sqlalchemy import Column, Integer, String, Date
from sqlalchemy.orm import relationship
from backend.app.core.database import Base


class Customer(Base):
    """
    SQLAlchemy model for customer registrations.
    Maps to sheet: 'Customer Management' (750 records).
    """
    __tablename__ = "customers"

    customer_id = Column(Integer, primary_key=True, index=True)
    customer_name = Column(String(100), nullable=False)
    registration_date = Column(Date, nullable=False)
    customer_profile = Column(String(50), nullable=False)
    location = Column(String(50), nullable=False, index=True)
    customer_segment = Column(String(50), nullable=False, index=True)

    # Relationships
    orders = relationship("Order", back_populates="customer")

    def __repr__(self) -> str:
        return f"<Customer(id={self.customer_id}, name='{self.customer_name}', location='{self.location}')>"
