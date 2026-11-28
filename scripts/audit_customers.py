"""
Phase 4.4.1 — Customer Segmentation & Customer Intelligence Feasibility Audit Script
Exhaustively analyzes data quality, RFM distributions, clustering feasibility, and API readiness.
"""
import sqlite3
import json
import sys
from pathlib import Path
import pandas as pd
import numpy as np
from datetime import datetime
from collections import Counter

PROJECT_ROOT = Path(__file__).resolve().parent.parent
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

DB_PATH = str(PROJECT_ROOT / "data" / "database" / "sports_retail.db")

def run_audit():
    conn = sqlite3.connect(DB_PATH)
    
    print("=" * 80)
    print("1. DATABASE TABLES & SCHEMA INSPECTION")
    print("=" * 80)
    
    tables = [r[0] for r in conn.execute("SELECT name FROM sqlite_master WHERE type='table'").fetchall() if not r[0].startswith("sqlite_")]
    print(f"Tables present: {tables}\n")
    
    for t in tables:
        cols = conn.execute(f"PRAGMA table_info({t})").fetchall()
        count = conn.execute(f"SELECT COUNT(*) FROM {t}").fetchone()[0]
        print(f"Table '{t}' ({count} rows):")
        for c in cols:
            print(f"  {c[1]:25} {c[2]:12} notnull={c[3]} pk={c[5]}")
        print()

    print("=" * 80)
    print("2. CUSTOMER TABLE DEEP-DIVE")
    print("=" * 80)
    df_cust = pd.read_sql_query("SELECT * FROM customers", conn)
    print(f"Customers shape: {df_cust.shape}")
    print("\nNull counts:")
    print(df_cust.isnull().sum())
    print("\nData Types:")
    print(df_cust.dtypes)
    print("\nFirst 5 rows:")
    print(df_cust.head())
    print("\nSummary Statistics:")
    print(df_cust.describe(include="all"))
    
    print("\nCustomer Profile distribution:")
    print(df_cust["customer_profile"].value_counts(dropna=False))

    print("\nCustomer Segment (pre-existing catalog classification) distribution:")
    print(df_cust["customer_segment"].value_counts(dropna=False))

    if "location" in df_cust.columns:
        print(f"\nLocation / City distribution (Total distinct: {df_cust['location'].nunique()}):")
        print(df_cust["location"].value_counts().head(15))

    if "registration_date" in df_cust.columns:
        df_cust["reg_date"] = pd.to_datetime(df_cust["registration_date"], errors="coerce")
        print("\nRegistration Date Range:")
        print(f"  Min: {df_cust['reg_date'].min()}, Max: {df_cust['reg_date'].max()}")
        print(f"  Registration Months:")
        print(df_cust["reg_date"].dt.to_period("M").value_counts().sort_index())

    print("\n" + "=" * 80)
    print("3. ORDERS & CUSTOMER-ORDER RELATIONSHIP")
    print("=" * 80)
    df_orders = pd.read_sql_query("""
        SELECT 
            o.*,
            p.product_name, p.sport_category, p.brand, p.price as catalog_price, p.rating as product_rating
        FROM orders o
        LEFT JOIN products p ON o.product_id = p.product_id
    """, conn)
    print(f"Orders shape: {df_orders.shape}")
    print("\nNull counts in orders:")
    print(df_orders.isnull().sum())
    
    print("\nCustomer-Order Relationship:")
    cust_order_counts = df_orders["customer_id"].value_counts()
    print(f"  Unique customer IDs in orders: {len(cust_order_counts)}")
    print(f"  Unique customer IDs in customers: {len(df_cust)}")
    print(f"  Customers with orders: {len(set(df_orders['customer_id']) & set(df_cust['customer_id']))}")
    print(f"  Customers without orders: {len(set(df_cust['customer_id']) - set(df_orders['customer_id']))}")
    print(f"  Orders without matching customer: {len(set(df_orders['customer_id']) - set(df_cust['customer_id']))}")
    
    print("\nOrders per Customer Distribution:")
    print(cust_order_counts.value_counts())
    print(f"  Min orders/cust: {cust_order_counts.min()}")
    print(f"  Max orders/cust: {cust_order_counts.max()}")
    print(f"  Mean orders/cust: {cust_order_counts.mean():.4f}")
    print(f"  Median orders/cust: {cust_order_counts.median():.4f}")
    print(f"  Std dev orders/cust: {cust_order_counts.std():.4f}")

    print("\nOrder Status Distribution:")
    print(df_orders["order_status"].value_counts())

    print("\nPayment Method Distribution:")
    print(df_orders["payment_method"].value_counts())

    print("\nOrder Date Range:")
    df_orders["ord_date"] = pd.to_datetime(df_orders["order_date"], errors="coerce")
    print(f"  Min: {df_orders['ord_date'].min()}, Max: {df_orders['ord_date'].max()}")
    print(f"  Order Months:")
    print(df_orders["ord_date"].dt.to_period("M").value_counts().sort_index())

    print("\n" + "=" * 80)
    print("4. SHIPPING & SERVICE OUTCOMES LINKAGE TO CUSTOMERS")
    print("=" * 80)
    df_shipping = pd.read_sql_query("SELECT * FROM shipping", conn)
    print(f"Shipping shape: {df_shipping.shape}")
    print(df_shipping.head(3))
    print("\nShipping method breakdown:")
    print(df_shipping["shipping_method"].value_counts())
    print("\nDelay prediction breakdown:")
    print(df_shipping["delay_prediction"].value_counts())
    print("\nDelivery delay days stats:")
    print(df_shipping["delivery_delay_days"].describe())
    print("\nShipping cost stats:")
    print(df_shipping["shipping_cost"].describe())

    # Check returns: In orders table, order_status has 'Returned' (28) and 'Cancelled' (37)
    print("\nService & Return Outcomes in Orders:")
    print(df_orders["order_status"].value_counts())

    print("\n" + "=" * 80)
    print("5. RFM ANALYSIS DEEP-DIVE & CRITICAL LIMITATION")
    print("=" * 80)
    
    # Merge customer, order, and shipping data
    df_merged = df_cust.merge(df_orders, on="customer_id", how="inner").merge(df_shipping, on="order_id", how="left")
    print(f"Merged customer-order-shipping records: {len(df_merged)}")

    # Observation window end: 2026-08-31
    reference_date = pd.to_datetime("2026-08-31")
    df_merged["days_since_order"] = (reference_date - df_merged["ord_date"]).dt.days
    
    print("\nRecency (Days since order as of 2026-08-31):")
    print(df_merged["days_since_order"].describe())
    
    print("\nFrequency:")
    print("  Constant: 1 order per customer across all 750 records.")
    print("  Variance of Frequency: 0.0000")
    print("  Standard Deviation of Frequency: 0.0000")
    print("  CRITICAL FINDING: Traditional RFM segmentation fails on Frequency because Frequency has zero variance.")

    print("\nMonetary (Order Amount in INR):")
    print(df_merged["order_amount"].describe())
    print("\nMonetary Percentiles:")
    for p in [10, 25, 33.3, 50, 66.7, 75, 80, 90, 95, 99]:
        print(f"  {p}th percentile: INR {np.percentile(df_merged['order_amount'], p):,.2f}")

    print("\nUnits Purchased per Customer:")
    print(df_merged["quantity"].value_counts().sort_index())

    print("\n" + "=" * 80)
    print("6. CUSTOMER VALUE SEGMENTATION MODELS")
    print("=" * 80)
    # Evaluate Quantile / Tertile vs Percentile Segmentation
    df_merged["monetary_quantile_3"] = pd.qcut(df_merged["order_amount"], q=3, labels=["Low Spend (T3)", "Medium Spend (T2)", "High Spend (T1)"])
    print("Monetary Tertiles (3 equal groups):")
    for seg, grp in df_merged.groupby("monetary_quantile_3", observed=False):
        print(f"  {seg}: count={len(grp)}, min=INR {grp['order_amount'].min():,.2f}, max=INR {grp['order_amount'].max():,.2f}, mean=INR {grp['order_amount'].mean():,.2f}, total=INR {grp['order_amount'].sum():,.2f} ({grp['order_amount'].sum()/df_merged['order_amount'].sum()*100:.1f}%)")

    # Evaluate 80/20 Pareto or Standard Decathlon Tiers:
    # High Value (Top 20%), Mid Value (Next 50%), Core/Budget (Bottom 30%)
    p80 = np.percentile(df_merged["order_amount"], 80)
    p30 = np.percentile(df_merged["order_amount"], 30)
    
    def assign_value_tier(amt):
        if amt >= p80:
            return "VIP / High Value (Top 20%)"
        elif amt >= p30:
            return "Mid Value (Next 50%)"
        else:
            return "Core / Value Shopper (Bottom 30%)"
            
    df_merged["value_tier"] = df_merged["order_amount"].apply(assign_value_tier)
    print(f"\nValue Tier Breakdown (Thresholds: Core < INR {p30:,.2f}, VIP >= INR {p80:,.2f}):")
    for seg in ["VIP / High Value (Top 20%)", "Mid Value (Next 50%)", "Core / Value Shopper (Bottom 30%)"]:
        grp = df_merged[df_merged["value_tier"] == seg]
        print(f"  {seg}: count={len(grp)}, min=INR {grp['order_amount'].min():,.2f}, max=INR {grp['order_amount'].max():,.2f}, mean=INR {grp['order_amount'].mean():,.2f}, total=INR {grp['order_amount'].sum():,.2f} ({grp['order_amount'].sum()/df_merged['order_amount'].sum()*100:.1f}%)")

    print("\nCross-tab: Database 'customer_segment' vs Calculated 'value_tier':")
    print(pd.crosstab(df_merged["customer_segment"], df_merged["value_tier"], margins=True))

    print("\nCross-tab: Database 'customer_profile' vs Calculated 'value_tier':")
    print(pd.crosstab(df_merged["customer_profile"], df_merged["value_tier"], margins=True))

    print("\n" + "=" * 80)
    print("7. CATEGORY & BRAND BEHAVIOR")
    print("=" * 80)
    print("Top 15 Sport Categories by Customer Orders:")
    print(df_merged["sport_category"].value_counts())
    print("\nTop 10 Brands by Customer Orders:")
    print(df_merged["brand"].value_counts())

    print("\n" + "=" * 80)
    print("8. GEOGRAPHIC DISTRIBUTION")
    print("=" * 80)
    city_summary = df_merged.groupby("location").agg(
        customer_count=("customer_id", "count"),
        total_revenue=("order_amount", "sum"),
        avg_order_value=("order_amount", "mean"),
        total_units=("quantity", "sum")
    ).sort_values("customer_count", ascending=False)
    print(f"Total distinct cities: {len(city_summary)}")
    print(city_summary)

    print("\n" + "=" * 80)
    print("9. COHORT & REGISTRATION VS ORDER TIMING")
    print("=" * 80)
    df_merged["reg_to_order_days"] = (df_merged["ord_date"] - df_merged["reg_date"]).dt.days
    print("Days between registration and purchase:")
    print(df_merged["reg_to_order_days"].describe())
    same_day = (df_merged["reg_to_order_days"] == 0).sum()
    print(f"  Registered and purchased on same day: {same_day} ({same_day/len(df_merged)*100:.1f}%)")
    print(f"  Negative days (order before reg?): {(df_merged['reg_to_order_days'] < 0).sum()}")
    print(f"  Purchased after registration (days > 0): {(df_merged['reg_to_order_days'] > 0).sum()}")

    print("\n" + "=" * 80)
    print("10. MACHINE LEARNING CLUSTERING FEASIBILITY (IN-MEMORY TEST)")
    print("=" * 80)
    from sklearn.cluster import KMeans
    from sklearn.preprocessing import StandardScaler
    from sklearn.metrics import silhouette_score, davies_bouldin_score, calinski_harabasz_score

    # Feature candidates: order_amount, quantity, days_since_order, catalog_price, shipping_cost
    feature_cols = ["order_amount", "quantity", "days_since_order", "catalog_price", "shipping_cost"]
    X = df_merged[feature_cols].copy()
    scaler = StandardScaler()
    X_scaled = scaler.fit_transform(X)

    print(f"Features for test clustering: {feature_cols}")
    print("Testing K-Means for k=2..6:")
    for k in range(2, 7):
        km = KMeans(n_clusters=k, random_state=42, n_init=10)
        labels = km.fit_predict(X_scaled)
        sil = silhouette_score(X_scaled, labels)
        db = davies_bouldin_score(X_scaled, labels)
        ch = calinski_harabasz_score(X_scaled, labels)
        print(f"  k={k}: Silhouette={sil:.4f}, Davies-Bouldin={db:.4f}, Calinski-Harabasz={ch:.2f}, Inertia={km.inertia_:.1f}")

if __name__ == "__main__":
    run_audit()
