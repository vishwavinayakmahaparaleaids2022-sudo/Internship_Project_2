"""
Unit and integration tests for Phase 3C.1: Product Demand & Inventory Risk Feasibility Audit.
Verifies dataset invariants, formula determinism, demand sparsity, and baseline calculations.
"""
import json
import sqlite3
import numpy as np
import pandas as pd
import pytest

from ml.config import DB_PATH, METRICS_DIR


@pytest.fixture(scope="module")
def db_conn():
    conn = sqlite3.connect(str(DB_PATH))
    yield conn
    conn.close()


def test_audit_json_artifact_exists():
    """Verify that the feasibility audit metrics JSON artifact exists and is valid."""
    audit_file = METRICS_DIR / "demand_inventory_feasibility_audit.json"
    assert audit_file.exists(), f"Audit file not found at {audit_file}"

    with open(audit_file, "r") as f:
        data = json.load(f)

    assert "catalog_summary" in data
    assert "inventory_rules_audit" in data
    assert "regression_baselines" in data
    assert "classification_baselines" in data
    assert "category_summary" in data


def test_catalog_and_order_counts_verification(db_conn):
    """Verify product catalog count (750) and order count (750) exactly match dataset."""
    prod_count = pd.read_sql_query("SELECT COUNT(*) FROM products", db_conn).iloc[0, 0]
    order_count = pd.read_sql_query("SELECT COUNT(*) FROM orders", db_conn).iloc[0, 0]
    inv_count = pd.read_sql_query("SELECT COUNT(*) FROM inventory", db_conn).iloc[0, 0]

    assert prod_count == 750
    assert order_count == 750
    assert inv_count == 750


def test_product_order_sparsity_distribution(db_conn):
    """Verify exact SKU order frequency distribution (265 zeros, 297 ones, 132 twos)."""
    query = """
        SELECT p.product_id, COUNT(o.order_id) as order_count
        FROM products p
        LEFT JOIN orders o ON p.product_id = o.product_id
        GROUP BY p.product_id
    """
    df = pd.read_sql_query(query, db_conn)

    counts = df["order_count"].value_counts().to_dict()
    assert counts.get(0) == 265  # 35.33% zero demand
    assert counts.get(1) == 297  # 39.60% 1 order
    assert counts.get(2) == 132  # 17.60% 2 orders
    assert counts.get(3) == 42
    assert counts.get(4) == 9
    assert counts.get(5) == 4
    assert counts.get(7) == 1
    assert df["order_count"].max() == 7

    # 92.53% of products have 2 or fewer orders
    low_order_pct = (265 + 297 + 132) / 750 * 100
    assert round(low_order_pct, 2) == 92.53


def test_future_inventory_requirement_is_deterministic(db_conn):
    """Verify future_inventory_requirement matches max(0, 2*reorder_level - current_stock) for 100% of rows."""
    df_inv = pd.read_sql_query("SELECT * FROM inventory", db_conn)
    expected = (df_inv["reorder_level"] * 2 - df_inv["current_stock"]).clip(lower=0)

    matches = (df_inv["future_inventory_requirement"] == expected).all()
    assert matches is True or matches == 1
    assert (df_inv["future_inventory_requirement"] == expected).sum() == 750


def test_low_stock_alert_is_deterministic_rule(db_conn):
    """Verify low_stock_alert matches (current_stock < reorder_level) for 100% of rows."""
    df_inv = pd.read_sql_query("SELECT * FROM inventory", db_conn)
    expected_alert = np.where(df_inv["current_stock"] < df_inv["reorder_level"], "ALERT", "OK")

    matches = (df_inv["low_stock_alert"] == expected_alert).all()
    assert matches is True or matches == 1
    assert (df_inv["low_stock_alert"] == expected_alert).sum() == 750

    counts = df_inv["low_stock_alert"].value_counts().to_dict()
    assert counts["ALERT"] == 91
    assert counts["OK"] == 659


def test_zero_active_stockouts_in_catalog(db_conn):
    """Verify there are zero active stockouts (current_stock == 0) in the catalog snapshot."""
    df_inv = pd.read_sql_query("SELECT current_stock FROM inventory", db_conn)
    zero_stock_count = (df_inv["current_stock"] == 0).sum()
    min_stock = df_inv["current_stock"].min()

    assert zero_stock_count == 0
    assert min_stock >= 5


def test_inventory_stock_out_decoupled_from_orders(db_conn):
    """Verify stock_out in inventory is decoupled from actual units sold in orders."""
    query = """
        SELECT i.product_id, i.stock_out, COALESCE(SUM(o.quantity), 0) as units_sold
        FROM inventory i
        LEFT JOIN orders o ON i.product_id = o.product_id
        GROUP BY i.product_id
    """
    df = pd.read_sql_query(query, db_conn)

    # Disconnected correlation (-0.0037)
    corr = df["stock_out"].corr(df["units_sold"])
    assert abs(corr) < 0.05
    assert (df["stock_out"] == df["units_sold"]).all() is False or (df["stock_out"] == df["units_sold"]).sum() < 10


def test_regression_and_classification_baselines_integrity():
    """Verify baseline metric calculations in audit json artifact."""
    audit_file = METRICS_DIR / "demand_inventory_feasibility_audit.json"
    with open(audit_file, "r") as f:
        audit = json.load(f)

    # Regression baselines
    reg_orders = audit["regression_baselines"]["orders"]
    assert reg_orders["mean_baseline"]["r2"] == 0.0
    assert reg_orders["category_mean_baseline"]["r2"] == 0.0112

    # Classification baselines
    cls_bin = audit["classification_baselines"]["binary_demand"]
    assert cls_bin["accuracy"] == 0.6467
    assert cls_bin["balanced_accuracy"] == 0.5000
    assert cls_bin["recall"] == 1.0
