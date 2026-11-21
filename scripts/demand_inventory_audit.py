"""
Comprehensive Data Audit and Feasibility Analysis for Product Demand and Inventory Risk (Phase 3C.1).
"""
import json
import sqlite3
import sys
from pathlib import Path
import numpy as np
import pandas as pd
from scipy import stats

# Add project root to sys.path
PROJECT_ROOT = Path(__file__).resolve().parent.parent
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

from ml.config import DB_PATH, METRICS_DIR


def run_demand_inventory_audit():
    print("=" * 70)
    print("PHASE 3C.1: PRODUCT DEMAND & INVENTORY RISK FEASIBILITY AUDIT")
    print("=" * 70)

    conn = sqlite3.connect(str(DB_PATH))

    # 1. Product-level order frequency, quantity, and revenue
    query_prod_orders = """
        SELECT 
            p.product_id,
            p.product_name,
            p.sport_category,
            p.brand,
            p.price,
            p.discount_pct,
            p.stock AS product_catalog_stock,
            p.rating,
            p.reorder_level AS product_reorder_level,
            COUNT(o.order_id) AS total_orders,
            COALESCE(SUM(o.quantity), 0) AS total_units_sold,
            COALESCE(SUM(o.order_amount), 0.0) AS total_revenue
        FROM products p
        LEFT JOIN orders o ON p.product_id = o.product_id
        GROUP BY p.product_id
        ORDER BY p.product_id ASC
    """
    df_prod = pd.read_sql_query(query_prod_orders, conn)
    total_skus = len(df_prod)
    print(f"Total Products in Catalog: {total_skus}")

    # Order count distribution breakdown
    order_counts = df_prod["total_orders"].value_counts().sort_index()
    order_counts_pct = (order_counts / total_skus * 100).round(2)
    order_freq_table = pd.DataFrame({
        "order_count": order_counts.index,
        "sku_count": order_counts.values,
        "sku_pct": order_counts_pct.values,
    })
    print("\n--- PRODUCT ORDER FREQUENCY DISTRIBUTION ---")
    print(order_freq_table.to_string(index=False))

    zero_orders = int((df_prod["total_orders"] == 0).sum())
    one_order = int((df_prod["total_orders"] == 1).sum())
    two_orders = int((df_prod["total_orders"] == 2).sum())
    three_plus = int((df_prod["total_orders"] >= 3).sum())
    max_orders = int(df_prod["total_orders"].max())

    # Summary statistics for order counts
    order_desc = df_prod["total_orders"].describe()
    order_skew = float(df_prod["total_orders"].skew())
    order_kurt = float(df_prod["total_orders"].kurtosis())

    # Summary statistics for quantity sold
    qty_desc = df_prod["total_units_sold"].describe()
    qty_skew = float(df_prod["total_units_sold"].skew())
    qty_kurt = float(df_prod["total_units_sold"].kurtosis())

    # Summary statistics for revenue
    rev_desc = df_prod["total_revenue"].describe()

    print("\n--- DEMAND SUMMARY METRICS ---")
    print(f"Total SKUs: {total_skus}")
    print(f"Zero-order SKUs: {zero_orders} ({zero_orders/total_skus*100:.2f}%)")
    print(f"1-order SKUs:    {one_order} ({one_order/total_skus*100:.2f}%)")
    print(f"2-order SKUs:    {two_orders} ({two_orders/total_skus*100:.2f}%)")
    print(f"3+ order SKUs:   {three_plus} ({three_plus/total_skus*100:.2f}%)")
    print(f"Max orders on single SKU: {max_orders}")
    print(f"Orders Mean: {order_desc['mean']:.4f}, Median: {order_desc['50%']:.1f}, Std: {order_desc['std']:.4f}, Skewness: {order_skew:.4f}, Kurtosis: {order_kurt:.4f}")
    print(f"Units Sold Mean: {qty_desc['mean']:.4f}, Median: {qty_desc['50%']:.1f}, Std: {qty_desc['std']:.4f}, Skewness: {qty_skew:.4f}, Kurtosis: {qty_kurt:.4f}")
    print(f"Revenue Mean: INR {rev_desc['mean']:.2f}, Median: INR {rev_desc['50%']:.2f}, Std: INR {rev_desc['std']:.2f}")

    # 2. Category-level demand aggregation
    cat_summary = df_prod.groupby("sport_category").agg(
        sku_count=("product_id", "count"),
        zero_order_skus=("total_orders", lambda s: (s == 0).sum()),
        total_orders=("total_orders", "sum"),
        total_units=("total_units_sold", "sum"),
        total_revenue=("total_revenue", "sum"),
        mean_orders_per_sku=("total_orders", "mean"),
        mean_units_per_sku=("total_units_sold", "mean"),
    ).reset_index()
    cat_summary["zero_order_pct"] = (cat_summary["zero_order_skus"] / cat_summary["sku_count"] * 100).round(2)
    cat_summary = cat_summary.sort_values(by="total_orders", ascending=False).reset_index(drop=True)

    print("\n--- CATEGORY-LEVEL DEMAND AGGREGATION (15 SPORT CATEGORIES) ---")
    print(cat_summary.to_string(index=False))

    # 3. Brand-level demand aggregation
    brand_summary = df_prod.groupby("brand").agg(
        sku_count=("product_id", "count"),
        zero_order_skus=("total_orders", lambda s: (s == 0).sum()),
        total_orders=("total_orders", "sum"),
        total_units=("total_units_sold", "sum"),
        total_revenue=("total_revenue", "sum"),
        mean_orders_per_sku=("total_orders", "mean"),
    ).reset_index()
    brand_summary["zero_order_pct"] = (brand_summary["zero_order_skus"] / brand_summary["sku_count"] * 100).round(2)
    brand_summary = brand_summary.sort_values(by="total_orders", ascending=False).reset_index(drop=True)

    print("\n--- BRAND-LEVEL DEMAND AGGREGATION (10 BRANDS) ---")
    print(brand_summary.to_string(index=False))

    # 4. Correlations with product attributes
    corr_cols = ["price", "discount_pct", "rating", "product_catalog_stock", "product_reorder_level", "total_orders", "total_units_sold"]
    corr_matrix = df_prod[corr_cols].corr()
    print("\n--- CORRELATION MATRIX (PRODUCT ATTRIBUTES VS DEMAND) ---")
    print(corr_matrix[["total_orders", "total_units_sold"]].round(4))

    # 5. Inventory Table Audit & Disconnection Analysis
    query_inv = "SELECT * FROM inventory"
    df_inv = pd.read_sql_query(query_inv, conn)
    print(f"\nInventory Table Rows: {len(df_inv)}")

    # Check future_inventory_requirement formula
    # formula: max(0, 2 * reorder_level - current_stock)
    calc_future_req = (df_inv["reorder_level"] * 2 - df_inv["current_stock"]).clip(lower=0)
    matches_formula = (df_inv["future_inventory_requirement"] == calc_future_req).all()
    num_formula_matches = int((df_inv["future_inventory_requirement"] == calc_future_req).sum())
    print(f"Does future_inventory_requirement == max(0, 2*reorder_level - current_stock) for 100% of rows? {matches_formula} ({num_formula_matches}/750)")

    # Check low_stock_alert rule
    # In retail/client dataset: low_stock_alert == ('ALERT' if current_stock < reorder_level else 'OK')
    calc_low_stock = np.where(df_inv["current_stock"] < df_inv["reorder_level"], "ALERT", "OK")
    matches_low_stock = bool((df_inv["low_stock_alert"] == calc_low_stock).all())
    num_low_stock_matches = int((df_inv["low_stock_alert"] == calc_low_stock).sum())
    print(f"Does low_stock_alert == ('ALERT' if current_stock < reorder_level else 'OK') for 100% of rows? {matches_low_stock} ({num_low_stock_matches}/750)")
    low_stock_counts = df_inv["low_stock_alert"].value_counts().to_dict()
    print(f"low_stock_alert distribution: {low_stock_counts}")

    # Check current_stock == 0 (stockout)
    zero_stock_count = int((df_inv["current_stock"] == 0).sum())
    min_current_stock = int(df_inv["current_stock"].min())
    max_current_stock = int(df_inv["current_stock"].max())
    print(f"Zero current_stock count (Active stockouts): {zero_stock_count} (Min stock: {min_current_stock}, Max stock: {max_current_stock})")

    # Audit stock_in and stock_out vs observed orders
    # Join inventory with df_prod
    merged_inv = pd.merge(df_inv, df_prod[["product_id", "total_orders", "total_units_sold"]], on="product_id")
    # Compare stock_out with total_units_sold
    stock_out_matches_sold = (merged_inv["stock_out"] == merged_inv["total_units_sold"]).all()
    stock_out_sold_corr = float(merged_inv["stock_out"].corr(merged_inv["total_units_sold"]))
    print(f"Does stock_out equal total_units_sold? {stock_out_matches_sold}")
    print(f"Correlation between stock_out and actual units sold: {stock_out_sold_corr:.4f}")
    print(f"stock_out summary:\n{merged_inv['stock_out'].describe().to_dict()}")
    print(f"actual total_units_sold summary:\n{merged_inv['total_units_sold'].describe().to_dict()}")

    # Compare product.stock with inventory.current_stock
    stock_matches = (df_prod["product_catalog_stock"] == df_inv["current_stock"]).all()
    reorder_matches = (df_prod["product_reorder_level"] == df_inv["reorder_level"]).all()
    print(f"Does products.stock == inventory.current_stock 100%? {stock_matches}")
    print(f"Does products.reorder_level == inventory.reorder_level 100%? {reorder_matches}")

    # 6. Candidate Targets & Baseline Calculations
    print("\n" + "=" * 50)
    print("TASK 5: DETERMINISTIC BASELINE CALCULATIONS")
    print("=" * 50)

    # --- Target A: Order Count (Regression) ---
    y_orders = df_prod["total_orders"].values
    mean_orders = np.mean(y_orders)
    median_orders = np.median(y_orders)
    zero_pred_orders = np.zeros_like(y_orders)

    # Category mean baseline
    cat_means = df_prod.groupby("sport_category")["total_orders"].transform("mean").values

    def calc_reg_metrics(y_true, y_pred):
        mae = float(np.mean(np.abs(y_true - y_pred)))
        rmse = float(np.sqrt(np.mean((y_true - y_pred) ** 2)))
        ss_tot = np.sum((y_true - np.mean(y_true)) ** 2)
        ss_res = np.sum((y_true - y_pred) ** 2)
        r2 = float(1.0 - (ss_res / ss_tot)) if ss_tot > 0 else 0.0
        return {"mae": round(mae, 4), "rmse": round(rmse, 4), "r2": round(r2, 4)}

    base_orders_mean = calc_reg_metrics(y_orders, np.full_like(y_orders, mean_orders))
    base_orders_median = calc_reg_metrics(y_orders, np.full_like(y_orders, median_orders))
    base_orders_cat = calc_reg_metrics(y_orders, cat_means)
    base_orders_zero = calc_reg_metrics(y_orders, zero_pred_orders)

    print("\nTarget A: Product Order Count (Regression Baselines):")
    print(f"  Mean Baseline ({mean_orders:.4f}):       MAE = {base_orders_mean['mae']}, RMSE = {base_orders_mean['rmse']}, R2 = {base_orders_mean['r2']}")
    print(f"  Median Baseline ({median_orders}):      MAE = {base_orders_median['mae']}, RMSE = {base_orders_median['rmse']}, R2 = {base_orders_median['r2']}")
    print(f"  Category-Mean Baseline:         MAE = {base_orders_cat['mae']}, RMSE = {base_orders_cat['rmse']}, R2 = {base_orders_cat['r2']}")
    print(f"  Zero-Order Baseline (0):        MAE = {base_orders_zero['mae']}, RMSE = {base_orders_zero['rmse']}, R2 = {base_orders_zero['r2']}")

    # --- Target B: Quantity Sold (Regression) ---
    y_qty = df_prod["total_units_sold"].values
    mean_qty = np.mean(y_qty)
    median_qty = np.median(y_qty)
    cat_qty_means = df_prod.groupby("sport_category")["total_units_sold"].transform("mean").values

    base_qty_mean = calc_reg_metrics(y_qty, np.full_like(y_qty, mean_qty))
    base_qty_median = calc_reg_metrics(y_qty, np.full_like(y_qty, median_qty))
    base_qty_cat = calc_reg_metrics(y_qty, cat_qty_means)
    base_qty_zero = calc_reg_metrics(y_qty, np.zeros_like(y_qty))

    print("\nTarget B: Quantity Sold (Regression Baselines):")
    print(f"  Mean Baseline ({mean_qty:.4f}):       MAE = {base_qty_mean['mae']}, RMSE = {base_qty_mean['rmse']}, R2 = {base_qty_mean['r2']}")
    print(f"  Median Baseline ({median_qty}):      MAE = {base_qty_median['mae']}, RMSE = {base_qty_median['rmse']}, R2 = {base_qty_median['r2']}")
    print(f"  Category-Mean Baseline:         MAE = {base_qty_cat['mae']}, RMSE = {base_qty_cat['rmse']}, R2 = {base_qty_cat['r2']}")
    print(f"  Zero-Quantity Baseline (0):     MAE = {base_qty_zero['mae']}, RMSE = {base_qty_zero['rmse']}, R2 = {base_qty_zero['r2']}")

    # --- Target C: Demand Classification (Binary: Zero Demand vs Active Demand) ---
    y_bin = (y_orders > 0).astype(int)  # 1 = Active (485), 0 = Zero Demand (265)
    maj_pred = np.ones_like(y_bin)  # Majority class = Active
    from sklearn.metrics import accuracy_score, balanced_accuracy_score, precision_score, recall_score, f1_score

    base_bin_acc = accuracy_score(y_bin, maj_pred)
    base_bin_bal_acc = balanced_accuracy_score(y_bin, maj_pred)
    base_bin_prec = precision_score(y_bin, maj_pred, zero_division=0)
    base_bin_rec = recall_score(y_bin, maj_pred, zero_division=0)
    base_bin_f1 = f1_score(y_bin, maj_pred, zero_division=0)
    base_bin_macro_f1 = f1_score(y_bin, maj_pred, average="macro", zero_division=0)

    print("\nTarget C: Binary Demand Classification (Zero vs Active Demand):")
    print(f"  Class 0 (Zero Demand): {int((y_bin == 0).sum())} ({int((y_bin == 0).sum())/len(y_bin)*100:.2f}%)")
    print(f"  Class 1 (Active Demand): {int((y_bin == 1).sum())} ({int((y_bin == 1).sum())/len(y_bin)*100:.2f}%)")
    print(f"  Majority Baseline (Predict Active): Acc = {base_bin_acc:.4f}, Bal Acc = {base_bin_bal_acc:.4f}, Prec = {base_bin_prec:.4f}, Rec = {base_bin_rec:.4f}, F1 = {base_bin_f1:.4f}, Macro F1 = {base_bin_macro_f1:.4f}")

    # --- Target C2: Multi-Tier Demand Classification ---
    # Tiers: 0 = Zero (265), 1 = Low (1 order: 297), 2 = Moderate (2 orders: 132), 3 = High (3+ orders: 56)
    def assign_tier(orders):
        if orders == 0:
            return 0
        elif orders == 1:
            return 1
        elif orders == 2:
            return 2
        else:
            return 3

    y_multi = np.array([assign_tier(o) for o in y_orders])
    tier_counts = pd.Series(y_multi).value_counts().sort_index().to_dict()
    maj_multi_pred = np.full_like(y_multi, 1)  # Majority class = Low (Tier 1, 297/750 = 39.6%)

    base_multi_acc = accuracy_score(y_multi, maj_multi_pred)
    base_multi_bal_acc = balanced_accuracy_score(y_multi, maj_multi_pred)
    base_multi_macro_f1 = f1_score(y_multi, maj_multi_pred, average="macro", zero_division=0)

    print("\nTarget C2: 4-Tier Demand Classification (Zero, Low, Moderate, High):")
    print(f"  Tier Counts: {tier_counts}")
    print(f"  Majority Baseline (Tier 1 Low): Acc = {base_multi_acc:.4f}, Bal Acc = {base_multi_bal_acc:.4f}, Macro F1 = {base_multi_macro_f1:.4f}")

    # --- Target E: Low-Stock Alert (Inventory Domain) ---
    y_low_stock = (df_inv["low_stock_alert"] == "ALERT").astype(int)
    low_stock_maj = np.zeros_like(y_low_stock)
    print("\nTarget E: Low Stock Alert (Classification):")
    print(f"  Low Stock = ALERT: {int((y_low_stock == 1).sum())} ({int((y_low_stock == 1).sum())/len(y_low_stock)*100:.2f}%)")
    print(f"  Low Stock = OK:    {int((y_low_stock == 0).sum())} ({int((y_low_stock == 0).sum())/len(y_low_stock)*100:.2f}%)")
    print(f"  Deterministic Formula Accuracy: {num_low_stock_matches/len(df_inv)*100:.1f}% (Rule: current_stock < reorder_level)")
    print(f"  Majority Baseline Accuracy: {accuracy_score(y_low_stock, low_stock_maj)*100:.2f}% (Predict OK)")

    # Save complete audit metrics to JSON
    audit_metrics = {
        "catalog_summary": {
            "total_products": total_skus,
            "total_orders": len(df_prod["total_orders"]),
            "zero_order_products": zero_orders,
            "zero_order_pct": round(zero_orders / total_skus * 100, 2),
            "one_order_products": one_order,
            "one_order_pct": round(one_order / total_skus * 100, 2),
            "two_order_products": two_orders,
            "two_order_pct": round(two_orders / total_skus * 100, 2),
            "three_plus_order_products": three_plus,
            "three_plus_order_pct": round(three_plus / total_skus * 100, 2),
            "max_orders_single_product": max_orders,
            "order_count_stats": {
                "mean": round(float(order_desc["mean"]), 4),
                "std": round(float(order_desc["std"]), 4),
                "median": round(float(order_desc["50%"]), 4),
                "skewness": round(order_skew, 4),
                "kurtosis": round(order_kurt, 4),
            },
            "quantity_sold_stats": {
                "mean": round(float(qty_desc["mean"]), 4),
                "std": round(float(qty_desc["std"]), 4),
                "median": round(float(qty_desc["50%"]), 4),
                "skewness": round(qty_skew, 4),
                "kurtosis": round(qty_kurt, 4),
            },
        },
        "inventory_rules_audit": {
            "future_inventory_requirement_matches_formula": bool(matches_formula),
            "future_req_formula": "max(0, 2 * reorder_level - current_stock)",
            "future_req_match_count": num_formula_matches,
            "low_stock_alert_matches_rule": bool(matches_low_stock),
            "low_stock_rule": "current_stock < reorder_level",
            "low_stock_match_count": num_low_stock_matches,
            "low_stock_distribution": low_stock_counts,
            "active_stockout_count_current_stock_zero": zero_stock_count,
            "stock_out_equals_actual_units_sold": bool(stock_out_matches_sold),
            "stock_out_sold_correlation": round(stock_out_sold_corr, 4),
        },
        "regression_baselines": {
            "orders": {
                "mean_baseline": base_orders_mean,
                "median_baseline": base_orders_median,
                "category_mean_baseline": base_orders_cat,
                "zero_baseline": base_orders_zero,
            },
            "quantity": {
                "mean_baseline": base_qty_mean,
                "median_baseline": base_qty_median,
                "category_mean_baseline": base_qty_cat,
                "zero_baseline": base_qty_zero,
            },
        },
        "classification_baselines": {
            "binary_demand": {
                "accuracy": round(float(base_bin_acc), 4),
                "balanced_accuracy": round(float(base_bin_bal_acc), 4),
                "precision": round(float(base_bin_prec), 4),
                "recall": round(float(base_bin_rec), 4),
                "f1_score": round(float(base_bin_f1), 4),
                "macro_f1": round(float(base_bin_macro_f1), 4),
            },
            "multitier_demand": {
                "tier_counts": tier_counts,
                "accuracy": round(float(base_multi_acc), 4),
                "balanced_accuracy": round(float(base_multi_bal_acc), 4),
                "macro_f1": round(float(base_multi_macro_f1), 4),
            },
        },
        "category_summary": cat_summary.to_dict(orient="records"),
    }

    output_path = METRICS_DIR / "demand_inventory_feasibility_audit.json"
    with open(output_path, "w") as f:
        json.dump(audit_metrics, f, indent=2)
    print(f"\nSaved feasibility audit metrics to: {output_path}")

    conn.close()


if __name__ == "__main__":
    run_demand_inventory_audit()
