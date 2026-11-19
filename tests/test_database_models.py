import pytest
import datetime
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError

from backend.app.models.product import Product
from backend.app.models.customer import Customer
from backend.app.models.order import Order
from backend.app.models.shipping import Shipping
from backend.app.models.inventory import Inventory


def test_models_crud_and_repr(test_db_session: Session):
    """
    Tests creating instances of all domain models, verifying attributes and string representations.
    """
    db = test_db_session

    product = Product(
        product_id=10001,
        product_name="Test Racket",
        sport_category="Badminton",
        brand="Perfly",
        price=1200.0,
        discount_pct=10.0,
        stock=50,
        rating=4.5,
        reorder_level=20,
    )
    db.add(product)

    customer = Customer(
        customer_id=20001,
        customer_name="John Doe",
        registration_date=datetime.date(2025, 1, 15),
        customer_profile="Adult",
        location="Bengaluru",
        customer_segment="Regular",
    )
    db.add(customer)
    db.flush()

    order = Order(
        order_id=50001,
        order_date=datetime.date(2026, 2, 1),
        customer_id=20001,
        product_id=10001,
        order_amount=2400.0,
        quantity=2,
        payment_method="UPI",
        order_status="Delivered",
    )
    db.add(order)
    db.flush()

    shipping = Shipping(
        order_id=50001,
        shipping_method="Express",
        shipping_cost=50.0,
        delivery_location="Bengaluru",
        expected_delivery_date=datetime.date(2026, 2, 3),
        actual_delivery_date=datetime.date(2026, 2, 3),
        delivery_delay_days=0,
        delay_prediction="On Time",
    )
    db.add(shipping)

    inventory = Inventory(
        product_id=10001,
        product_name="Test Racket",
        current_stock=50,
        reorder_level=20,
        stock_in=100,
        stock_out=50,
        low_stock_alert="OK",
        future_inventory_requirement=0,
    )
    db.add(inventory)
    db.commit()

    # Query back and verify
    queried_order = db.query(Order).filter(Order.order_id == 50001).first()
    assert queried_order is not None
    assert queried_order.customer.customer_name == "John Doe"
    assert queried_order.product.product_name == "Test Racket"
    assert queried_order.shipping.shipping_method == "Express"
    assert product.inventory.current_stock == 50

    # Test reprs
    assert "Test Racket" in repr(product)
    assert "John Doe" in repr(customer)
    assert "50001" in repr(order)
    assert "Express" in repr(shipping)
    assert "10001" in repr(inventory)


def test_foreign_key_enforcement_invalid_customer(test_db_session: Session):
    """
    Verifies that inserting an order with an invalid customer_id raises IntegrityError.
    """
    db = test_db_session

    product = Product(
        product_id=10001,
        product_name="Test Racket",
        sport_category="Badminton",
        brand="Perfly",
        price=1200.0,
        discount_pct=10.0,
        stock=50,
        rating=4.5,
        reorder_level=20,
    )
    db.add(product)
    db.flush()

    invalid_order = Order(
        order_id=50001,
        order_date=datetime.date(2026, 2, 1),
        customer_id=99999,  # Non-existent customer
        product_id=10001,
        order_amount=2400.0,
        quantity=2,
        payment_method="UPI",
        order_status="Delivered",
    )
    db.add(invalid_order)

    with pytest.raises(IntegrityError):
        db.commit()
    db.rollback()


def test_cascade_delete_product_deletes_inventory(test_db_session: Session):
    """
    Verifies that deleting a product cascades to its associated inventory record.
    """
    db = test_db_session

    product = Product(
        product_id=10099,
        product_name="Temp Item",
        sport_category="Running",
        brand="Kalenji",
        price=500.0,
        discount_pct=0.0,
        stock=10,
        rating=4.0,
        reorder_level=5,
    )
    db.add(product)
    db.flush()

    inventory = Inventory(
        product_id=10099,
        product_name="Temp Item",
        current_stock=10,
        reorder_level=5,
        stock_in=10,
        stock_out=0,
        low_stock_alert="OK",
        future_inventory_requirement=0,
    )
    db.add(inventory)
    db.commit()

    assert db.query(Inventory).filter(Inventory.product_id == 10099).count() == 1

    # Delete product
    db.delete(product)
    db.commit()

    # Inventory must be cascaded
    assert db.query(Inventory).filter(Inventory.product_id == 10099).count() == 0
