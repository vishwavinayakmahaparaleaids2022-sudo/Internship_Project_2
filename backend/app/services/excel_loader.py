from pathlib import Path
from typing import Dict, Any, Tuple
import pandas as pd
from backend.app.core.config import settings
from backend.app.core.logging import logger


class ExcelDataLoader:
    """
    Service responsible for loading, parsing, and type-casting sheets from
    the client Excel workbook (Decathlon_Sports_India.xlsx) without mutating
    the original file or dropping records.
    """

    REQUIRED_SHEETS = [
        "Product Management",
        "Customer Management",
        "Order & Sales",
        "Shipping & Delivery",
        "Inventory Management",
        "Purchase History",
    ]

    def __init__(self, excel_path: Path | str | None = None):
        self.excel_path = Path(excel_path) if excel_path else settings.EXCEL_FILE_PATH

    def load_all_sheets(self) -> Dict[str, pd.DataFrame]:
        """
        Loads all required sheets from the client workbook and standardizes datatypes.
        Raises FileNotFoundError if the workbook is missing.
        Raises ValueError if required sheets or columns are missing.
        """
        if not self.excel_path.exists():
            raise FileNotFoundError(f"Client Excel file not found at: {self.excel_path}")

        logger.info(f"Loading Excel workbook from: {self.excel_path}")
        xls = pd.ExcelFile(self.excel_path)
        sheet_names = xls.sheet_names

        # Verify sheet existence
        missing_sheets = [s for s in self.REQUIRED_SHEETS if s not in sheet_names]
        if missing_sheets:
            raise ValueError(f"Missing required sheets in workbook: {missing_sheets}")

        datasets: Dict[str, pd.DataFrame] = {}

        # 1. Product Management
        df_prod = pd.read_excel(xls, "Product Management")
        df_prod = self._standardize_products(df_prod)
        datasets["products"] = df_prod

        # 2. Customer Management
        df_cust = pd.read_excel(xls, "Customer Management")
        df_cust = self._standardize_customers(df_cust)
        datasets["customers"] = df_cust

        # 3. Order & Sales
        df_orders = pd.read_excel(xls, "Order & Sales")
        df_orders = self._standardize_orders(df_orders)
        datasets["orders"] = df_orders

        # 4. Shipping & Delivery
        df_ship = pd.read_excel(xls, "Shipping & Delivery")
        df_ship = self._standardize_shipping(df_ship)
        datasets["shipping"] = df_ship

        # 5. Inventory Management
        df_inv = pd.read_excel(xls, "Inventory Management")
        df_inv = self._standardize_inventory(df_inv)
        datasets["inventory"] = df_inv

        # 6. Purchase History (Raw reference view)
        df_purchase = pd.read_excel(xls, "Purchase History")
        df_purchase = self._standardize_purchase_history(df_purchase)
        datasets["purchase_history"] = df_purchase

        logger.info(
            f"Successfully loaded and standardized {len(datasets)} sheets from workbook. "
            f"Products: {len(df_prod)}, Customers: {len(df_cust)}, Orders: {len(df_orders)}, "
            f"Shipping: {len(df_ship)}, Inventory: {len(df_inv)}, Purchase History: {len(df_purchase)}"
        )

        return datasets

    def _standardize_products(self, df: pd.DataFrame) -> pd.DataFrame:
        df = df.copy()
        required_cols = [
            "Product ID", "Product Name", "Sport Category", "Brand",
            "Price", "Discount (%)", "Stock", "Rating", "Reorder Level"
        ]
        self._check_columns("Product Management", df, required_cols)
        
        # Standardize types
        df["Product ID"] = df["Product ID"].astype(int)
        df["Product Name"] = df["Product Name"].astype(str).str.strip()
        df["Sport Category"] = df["Sport Category"].astype(str).str.strip()
        df["Brand"] = df["Brand"].astype(str).str.strip()
        df["Price"] = df["Price"].astype(float)
        df["Discount (%)"] = df["Discount (%)"].astype(float)
        df["Stock"] = df["Stock"].astype(int)
        df["Rating"] = df["Rating"].astype(float)
        df["Reorder Level"] = df["Reorder Level"].astype(int)

        # Standard internal column names for database mapping
        df = df.rename(columns={
            "Product ID": "product_id",
            "Product Name": "product_name",
            "Sport Category": "sport_category",
            "Brand": "brand",
            "Price": "price",
            "Discount (%)": "discount_pct",
            "Stock": "stock",
            "Rating": "rating",
            "Reorder Level": "reorder_level",
        })
        return df

    def _standardize_customers(self, df: pd.DataFrame) -> pd.DataFrame:
        df = df.copy()
        required_cols = [
            "Customer ID", "Customer Name", "Registration Date",
            "Customer Profile", "Location", "Customer Segment"
        ]
        self._check_columns("Customer Management", df, required_cols)

        df["Customer ID"] = df["Customer ID"].astype(int)
        df["Customer Name"] = df["Customer Name"].astype(str).str.strip()
        df["Registration Date"] = pd.to_datetime(df["Registration Date"]).dt.date
        df["Customer Profile"] = df["Customer Profile"].astype(str).str.strip()
        df["Location"] = df["Location"].astype(str).str.strip()
        df["Customer Segment"] = df["Customer Segment"].astype(str).str.strip()

        df = df.rename(columns={
            "Customer ID": "customer_id",
            "Customer Name": "customer_name",
            "Registration Date": "registration_date",
            "Customer Profile": "customer_profile",
            "Location": "location",
            "Customer Segment": "customer_segment",
        })
        return df

    def _standardize_orders(self, df: pd.DataFrame) -> pd.DataFrame:
        df = df.copy()
        required_cols = [
            "Order ID", "Order Date", "Customer ID", "Product ID",
            "Order Amount", "Quantity", "Payment Method", "Order Status"
        ]
        self._check_columns("Order & Sales", df, required_cols)

        df["Order ID"] = df["Order ID"].astype(int)
        df["Order Date"] = pd.to_datetime(df["Order Date"]).dt.date
        df["Customer ID"] = df["Customer ID"].astype(int)
        df["Product ID"] = df["Product ID"].astype(int)
        df["Order Amount"] = df["Order Amount"].astype(float)
        df["Quantity"] = df["Quantity"].astype(int)
        df["Payment Method"] = df["Payment Method"].astype(str).str.strip()
        df["Order Status"] = df["Order Status"].astype(str).str.strip()

        df = df.rename(columns={
            "Order ID": "order_id",
            "Order Date": "order_date",
            "Customer ID": "customer_id",
            "Product ID": "product_id",
            "Order Amount": "order_amount",
            "Quantity": "quantity",
            "Payment Method": "payment_method",
            "Order Status": "order_status",
        })
        return df

    def _standardize_shipping(self, df: pd.DataFrame) -> pd.DataFrame:
        df = df.copy()
        required_cols = [
            "Order ID", "Shipping Method", "Shipping Cost", "Delivery Location",
            "Expected Delivery Date", "Actual Delivery Date",
            "Delivery Delay (Days)", "Delay Prediction"
        ]
        self._check_columns("Shipping & Delivery", df, required_cols)

        df["Order ID"] = df["Order ID"].astype(int)
        df["Shipping Method"] = df["Shipping Method"].astype(str).str.strip()
        df["Shipping Cost"] = df["Shipping Cost"].astype(float)
        df["Delivery Location"] = df["Delivery Location"].astype(str).str.strip()
        df["Expected Delivery Date"] = pd.to_datetime(df["Expected Delivery Date"]).dt.date
        df["Actual Delivery Date"] = pd.to_datetime(df["Actual Delivery Date"]).dt.date
        df["Delivery Delay (Days)"] = df["Delivery Delay (Days)"].astype(int)
        df["Delay Prediction"] = df["Delay Prediction"].astype(str).str.strip()

        df = df.rename(columns={
            "Order ID": "order_id",
            "Shipping Method": "shipping_method",
            "Shipping Cost": "shipping_cost",
            "Delivery Location": "delivery_location",
            "Expected Delivery Date": "expected_delivery_date",
            "Actual Delivery Date": "actual_delivery_date",
            "Delivery Delay (Days)": "delivery_delay_days",
            "Delay Prediction": "delay_prediction",
        })
        return df

    def _standardize_inventory(self, df: pd.DataFrame) -> pd.DataFrame:
        df = df.copy()
        required_cols = [
            "Product ID", "Product Name", "Current Stock", "Reorder Level",
            "Stock-in", "Stock-out", "Low-stock Alert", "Future Inventory Requirement"
        ]
        self._check_columns("Inventory Management", df, required_cols)

        df["Product ID"] = df["Product ID"].astype(int)
        df["Product Name"] = df["Product Name"].astype(str).str.strip()
        df["Current Stock"] = df["Current Stock"].astype(int)
        df["Reorder Level"] = df["Reorder Level"].astype(int)
        df["Stock-in"] = df["Stock-in"].astype(int)
        df["Stock-out"] = df["Stock-out"].astype(int)
        df["Low-stock Alert"] = df["Low-stock Alert"].astype(str).str.strip()
        df["Future Inventory Requirement"] = df["Future Inventory Requirement"].astype(int)

        df = df.rename(columns={
            "Product ID": "product_id",
            "Product Name": "product_name",
            "Current Stock": "current_stock",
            "Reorder Level": "reorder_level",
            "Stock-in": "stock_in",
            "Stock-out": "stock_out",
            "Low-stock Alert": "low_stock_alert",
            "Future Inventory Requirement": "future_inventory_requirement",
        })
        return df

    def _standardize_purchase_history(self, df: pd.DataFrame) -> pd.DataFrame:
        df = df.copy()
        df["Order ID"] = df["Order ID"].astype(int)
        df["Order Date"] = pd.to_datetime(df["Order Date"]).dt.date
        df["Customer ID"] = df["Customer ID"].astype(int)
        df["Buyer Name"] = df["Buyer Name"].astype(str).str.strip()
        df["Product ID"] = df["Product ID"].astype(int)
        df["Product Name"] = df["Product Name"].astype(str).str.strip()
        df["Sport Category"] = df["Sport Category"].astype(str).str.strip()
        df["Brand"] = df["Brand"].astype(str).str.strip()
        df["Quantity"] = df["Quantity"].astype(int)
        df["Order Amount"] = df["Order Amount"].astype(float)
        df["Payment Method"] = df["Payment Method"].astype(str).str.strip()
        df["Order Status"] = df["Order Status"].astype(str).str.strip()
        df["Location"] = df["Location"].astype(str).str.strip()
        df["Customer Segment"] = df["Customer Segment"].astype(str).str.strip()
        return df

    @staticmethod
    def _check_columns(sheet_name: str, df: pd.DataFrame, expected: list[str]) -> None:
        missing = [c for c in expected if c not in df.columns]
        if missing:
            raise ValueError(f"Sheet '{sheet_name}' is missing expected columns: {missing}")
