from sqlalchemy import Column, Integer, String, Float
from sqlalchemy.orm import relationship
from backend.app.core.database import Base


class Product(Base):
    """
    SQLAlchemy model for sports products catalog.
    Maps to sheet: 'Product Management' (750 records).
    """
    __tablename__ = "products"

    product_id = Column(Integer, primary_key=True, index=True)
    product_name = Column(String(150), nullable=False)
    sport_category = Column(String(50), nullable=False, index=True)
    brand = Column(String(50), nullable=False, index=True)
    price = Column(Float, nullable=False)
    discount_pct = Column(Float, nullable=False)
    stock = Column(Integer, nullable=False)
    rating = Column(Float, nullable=False)
    reorder_level = Column(Integer, nullable=False)

    # Relationships
    orders = relationship("Order", back_populates="product")
    inventory = relationship("Inventory", back_populates="product", uselist=False, cascade="all, delete-orphan")

    def __repr__(self) -> str:
        return f"<Product(id={self.product_id}, name='{self.product_name}', sport='{self.sport_category}', price={self.price})>"
