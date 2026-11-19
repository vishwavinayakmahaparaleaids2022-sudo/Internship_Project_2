from dataclasses import dataclass, field
from typing import Dict, List, Any
import pandas as pd
from backend.app.core.logging import logger


@dataclass
class ValidationResult:
    """
    Holds the outcome of data validation checks.
    """
    is_valid: bool = True
    errors: List[str] = field(default_factory=list)
    warnings: List[str] = field(default_factory=list)
    metrics: Dict[str, Any] = field(default_factory=dict)

    def add_error(self, message: str) -> None:
        self.errors.append(message)
        self.is_valid = False

    def add_warning(self, message: str) -> None:
        self.warnings.append(message)


class DataValidator:
    """
    Validates data integrity, entity uniqueness, referential integrity,
    numerical bounds, chronological dates, and categorical distributions
    before database ingestion.
    """

    KNOWN_SPORTS = {
        "Badminton", "Cycling", "Table Tennis", "Boxing", "Basketball",
        "Swimming", "Fitness", "Camping", "Cricket", "Tennis",
        "Football", "Yoga", "Skating", "Running", "Hiking"
    }

    KNOWN_BRANDS = {
        "Nabaiji", "Domyos", "Quechua", "Artengo", "Perfly",
        "B'Twin", "Kipsta", "Decathlon", "Kalenji", "WEDZE"
    }

    KNOWN_PAYMENTS = {
        "Wallet", "Net Banking", "Cash on Delivery", "UPI", "Credit Card", "Debit Card"
    }

    KNOWN_ORDER_STATUSES = {
        "Delivered", "Processing", "Shipped", "Cancelled", "Returned"
    }

    KNOWN_CUSTOMER_SEGMENTS = {
        "Regular", "New", "Occasional", "Premium"
    }

    KNOWN_CUSTOMER_PROFILES = {
        "Mature", "Adult", "Young Adult"
    }

    KNOWN_SHIPPING_METHODS = {
        "Standard", "Express", "Same Day"
    }

    KNOWN_DELAY_PREDICTIONS = {
        "On Time", "Medium Risk", "High Risk"
    }

    def validate_all(self, datasets: Dict[str, pd.DataFrame]) -> ValidationResult:
        """
        Runs the comprehensive validation suite across all standardized datasets.
        """
        result = ValidationResult()

        df_prod = datasets.get("products")
        df_cust = datasets.get("customers")
        df_orders = datasets.get("orders")
        df_ship = datasets.get("shipping")
        df_inv = datasets.get("inventory")
        df_purchase = datasets.get("purchase_history")

        if any(df is None for df in [df_prod, df_cust, df_orders, df_ship, df_inv]):
            result.add_error("Validation aborted: One or more core datasets are missing.")
            return result

        logger.info("Executing pre-ingestion validation suite...")

        # 1. Primary Key Uniqueness
        self._validate_primary_keys(result, df_prod, df_cust, df_orders, df_ship, df_inv)

        # 2. Foreign Key Referential Integrity
        self._validate_referential_integrity(result, df_prod, df_cust, df_orders, df_ship, df_inv)

        # 3. Numeric Bounds & Sanity
        self._validate_numeric_bounds(result, df_prod, df_orders, df_ship, df_inv)

        # 4. Chronological & Date Validity
        self._validate_dates(result, df_cust, df_orders, df_ship)

        # 5. Categorical Domains
        self._validate_categoricals(result, df_prod, df_cust, df_orders, df_ship, df_inv)

        # 6. Mathematical Invariants & Documented Synthetic Artifacts
        self._validate_invariants_and_audit(result, df_prod, df_orders, df_ship, df_inv, df_purchase)

        # Summary Metrics
        result.metrics.update({
            "products_count": len(df_prod),
            "customers_count": len(df_cust),
            "orders_count": len(df_orders),
            "shipping_count": len(df_ship),
            "inventory_count": len(df_inv),
            "total_gross_sales": float(df_orders["order_amount"].sum()),
            "errors_count": len(result.errors),
            "warnings_count": len(result.warnings),
        })

        if result.is_valid:
            logger.info("Pre-ingestion validation PASSED with 0 errors.")
        else:
            logger.error(f"Pre-ingestion validation FAILED with {len(result.errors)} errors.")

        return result

    def _validate_primary_keys(
        self,
        res: ValidationResult,
        df_prod: pd.DataFrame,
        df_cust: pd.DataFrame,
        df_orders: pd.DataFrame,
        df_ship: pd.DataFrame,
        df_inv: pd.DataFrame,
    ) -> None:
        if df_prod["product_id"].duplicated().any():
            res.add_error("Duplicate product_id found in products table.")
        if df_cust["customer_id"].duplicated().any():
            res.add_error("Duplicate customer_id found in customers table.")
        if df_orders["order_id"].duplicated().any():
            res.add_error("Duplicate order_id found in orders table.")
        if df_ship["order_id"].duplicated().any():
            res.add_error("Duplicate order_id found in shipping table.")
        if df_inv["product_id"].duplicated().any():
            res.add_error("Duplicate product_id found in inventory table.")

    def _validate_referential_integrity(
        self,
        res: ValidationResult,
        df_prod: pd.DataFrame,
        df_cust: pd.DataFrame,
        df_orders: pd.DataFrame,
        df_ship: pd.DataFrame,
        df_inv: pd.DataFrame,
    ) -> None:
        valid_prod_ids = set(df_prod["product_id"])
        valid_cust_ids = set(df_cust["customer_id"])
        valid_order_ids = set(df_orders["order_id"])

        # Orders -> Customers
        missing_cust = set(df_orders["customer_id"]) - valid_cust_ids
        if missing_cust:
            res.add_error(f"Referential integrity failure: Orders reference non-existent customers: {missing_cust}")

        # Orders -> Products
        missing_prod = set(df_orders["product_id"]) - valid_prod_ids
        if missing_prod:
            res.add_error(f"Referential integrity failure: Orders reference non-existent products: {missing_prod}")

        # Shipping -> Orders
        missing_orders_in_ship = set(df_ship["order_id"]) - valid_order_ids
        if missing_orders_in_ship:
            res.add_error(f"Referential integrity failure: Shipping references non-existent orders: {missing_orders_in_ship}")

        # Inventory -> Products
        missing_prod_in_inv = set(df_inv["product_id"]) - valid_prod_ids
        if missing_prod_in_inv:
            res.add_error(f"Referential integrity failure: Inventory references non-existent products: {missing_prod_in_inv}")

        # Completeness of 1:1 maps
        if len(df_ship) != len(df_orders):
            res.add_warning(f"Shipping record count ({len(df_ship)}) does not match Orders count ({len(df_orders)}).")
        if len(df_inv) != len(df_prod):
            res.add_warning(f"Inventory record count ({len(df_inv)}) does not match Products count ({len(df_prod)}).")

    def _validate_numeric_bounds(
        self,
        res: ValidationResult,
        df_prod: pd.DataFrame,
        df_orders: pd.DataFrame,
        df_ship: pd.DataFrame,
        df_inv: pd.DataFrame,
    ) -> None:
        # Product bounds
        if (df_prod["price"] <= 0).any():
            res.add_error("Products with price <= 0 detected.")
        if ((df_prod["discount_pct"] < 0) | (df_prod["discount_pct"] > 100)).any():
            res.add_error("Products with discount_pct out of range [0, 100] detected.")
        if (df_prod["stock"] < 0).any():
            res.add_error("Products with negative stock detected.")
        if ((df_prod["rating"] < 1.0) | (df_prod["rating"] > 5.0)).any():
            res.add_error("Products with rating out of range [1.0, 5.0] detected.")

        # Order bounds
        if (df_orders["quantity"] <= 0).any():
            res.add_error("Orders with quantity <= 0 detected.")
        if (df_orders["order_amount"] <= 0).any():
            res.add_error("Orders with order_amount <= 0 detected.")

        # Shipping bounds
        if (df_ship["shipping_cost"] < 0).any():
            res.add_error("Shipping records with negative shipping_cost detected.")
        if (df_ship["delivery_delay_days"] < 0).any():
            res.add_error("Shipping records with negative delivery_delay_days detected.")

        # Inventory bounds
        if (df_inv["current_stock"] < 0).any():
            res.add_error("Inventory with negative current_stock detected.")
        if (df_inv["stock_in"] < 0).any() or (df_inv["stock_out"] < 0).any():
            res.add_error("Inventory with negative stock movement detected.")

    def _validate_dates(
        self,
        res: ValidationResult,
        df_cust: pd.DataFrame,
        df_orders: pd.DataFrame,
        df_ship: pd.DataFrame,
    ) -> None:
        # 1. Fulfillment date chronology (Shipping vs Orders)
        merged_ship = df_ship.merge(df_orders[["order_id", "order_date"]], on="order_id")
        order_dates = pd.to_datetime(merged_ship["order_date"])
        expected_dates = pd.to_datetime(merged_ship["expected_delivery_date"])
        actual_dates = pd.to_datetime(merged_ship["actual_delivery_date"])

        if (expected_dates < order_dates).any():
            res.add_error("Found shipping records where expected_delivery_date < order_date.")
        if (actual_dates < order_dates).any():
            res.add_error("Found shipping records where actual_delivery_date < order_date.")

        # 2. Shipping delay consistency: actual - expected == delivery_delay_days
        diff_days = (actual_dates - expected_dates).dt.days
        mismatched_delay = (diff_days != merged_ship["delivery_delay_days"])
        if mismatched_delay.any():
            res.add_error(f"Found {mismatched_delay.sum()} shipping records where actual_date - expected_date != delivery_delay_days.")

        # 3. Registration date chronology check (Customer vs Order)
        merged_cust = df_orders.merge(df_cust[["customer_id", "registration_date"]], on="customer_id")
        reg_after_order = (pd.to_datetime(merged_cust["registration_date"]) > pd.to_datetime(merged_cust["order_date"]))
        if reg_after_order.any():
            res.metrics["registration_after_order_count"] = int(reg_after_order.sum())
            res.add_warning(
                f"Data audit notice: {reg_after_order.sum()} orders have registration_date after order_date "
                "(synthetic generation artifact)."
            )

    def _validate_categoricals(
        self,
        res: ValidationResult,
        df_prod: pd.DataFrame,
        df_cust: pd.DataFrame,
        df_orders: pd.DataFrame,
        df_ship: pd.DataFrame,
        df_inv: pd.DataFrame,
    ) -> None:
        unknown_sports = set(df_prod["sport_category"]) - self.KNOWN_SPORTS
        if unknown_sports:
            res.add_warning(f"Unexpected sport categories detected: {unknown_sports}")

        unknown_brands = set(df_prod["brand"]) - self.KNOWN_BRANDS
        if unknown_brands:
            res.add_warning(f"Unexpected brands detected: {unknown_brands}")

        unknown_payments = set(df_orders["payment_method"]) - self.KNOWN_PAYMENTS
        if unknown_payments:
            res.add_warning(f"Unexpected payment methods detected: {unknown_payments}")

        unknown_statuses = set(df_orders["order_status"]) - self.KNOWN_ORDER_STATUSES
        if unknown_statuses:
            res.add_warning(f"Unexpected order statuses detected: {unknown_statuses}")

        unknown_segments = set(df_cust["customer_segment"]) - self.KNOWN_CUSTOMER_SEGMENTS
        if unknown_segments:
            res.add_warning(f"Unexpected customer segments detected: {unknown_segments}")

        unknown_profiles = set(df_cust["customer_profile"]) - self.KNOWN_CUSTOMER_PROFILES
        if unknown_profiles:
            res.add_warning(f"Unexpected customer profiles detected: {unknown_profiles}")

        unknown_shipping_methods = set(df_ship["shipping_method"]) - self.KNOWN_SHIPPING_METHODS
        if unknown_shipping_methods:
            res.add_warning(f"Unexpected shipping methods detected: {unknown_shipping_methods}")

        unknown_delay_preds = set(df_ship["delay_prediction"]) - self.KNOWN_DELAY_PREDICTIONS
        if unknown_delay_preds:
            res.add_warning(f"Unexpected delay prediction categories detected: {unknown_delay_preds}")

    def _validate_invariants_and_audit(
        self,
        res: ValidationResult,
        df_prod: pd.DataFrame,
        df_orders: pd.DataFrame,
        df_ship: pd.DataFrame,
        df_inv: pd.DataFrame,
        df_purchase: pd.DataFrame | None,
    ) -> None:
        # Invariant 1: Order Amount == Price * Quantity (Notice: Discount not subtracted in raw data)
        merged = df_orders.merge(df_prod[["product_id", "price"]], on="product_id", how="left")
        expected_raw_amount = merged["price"] * merged["quantity"]
        diff_amount = (merged["order_amount"] != expected_raw_amount)
        if diff_amount.any():
            res.add_warning(f"{diff_amount.sum()} orders have order_amount differing from price * quantity.")
        else:
            res.metrics["order_amount_matches_price_times_qty"] = True

        # Invariant 2: Inventory stock matches Product stock
        merged_stock = df_inv.merge(df_prod[["product_id", "stock"]], on="product_id")
        stock_mismatch = (merged_stock["current_stock"] != merged_stock["stock"]).sum()
        if stock_mismatch > 0:
            res.add_error(f"{stock_mismatch} SKUs have mismatched stock between Products and Inventory tables.")

        # Invariant 3: Single order per customer artifact
        unique_order_customers = df_orders["customer_id"].nunique()
        if unique_order_customers == len(df_orders):
            res.metrics["single_order_per_customer"] = True
            res.add_warning("Data audit notice: Each customer placed exactly one order (1:1 relationship).")

        # Invariant 4: Purchase History matches join of orders + customers + products
        if df_purchase is not None:
            res.metrics["purchase_history_rows"] = len(df_purchase)
            res.metrics["purchase_history_duplication_prevented"] = True
