"""
Phase 4.3.3 Independent QA Audit Script
Validates API endpoints, calculations, and investigates ABC discrepancies.
"""
import json
import sqlite3
import urllib.request
import urllib.parse
from pathlib import Path
from collections import defaultdict

BASE = "http://127.0.0.1:8000/api/v1"

def api_get(path):
    url = f"{BASE}{path}"
    req = urllib.request.Request(url)
    try:
        with urllib.request.urlopen(req) as resp:
            return resp.status, json.loads(resp.read().decode())
    except urllib.error.HTTPError as e:
        body = e.read().decode()
        try:
            return e.code, json.loads(body)
        except Exception:
            return e.code, body

def api_post(path, data):
    url = f"{BASE}{path}"
    payload = json.dumps(data).encode("utf-8")
    req = urllib.request.Request(url, data=payload, headers={"Content-Type": "application/json"})
    try:
        with urllib.request.urlopen(req) as resp:
            return resp.status, json.loads(resp.read().decode())
    except urllib.error.HTTPError as e:
        body = e.read().decode()
        try:
            return e.code, json.loads(body)
        except Exception:
            return e.code, body

def run_qa():
    print("=" * 70)
    print("1. DATABASE GROUND TRUTH & BACKEND ENDPOINTS AUDIT")
    print("=" * 70)
    
    # Check SQLite direct
    PROJECT_ROOT = Path(__file__).resolve().parent.parent
    db_path = PROJECT_ROOT / "data" / "database" / "sports_retail.db"
    conn = sqlite3.connect(str(db_path))
    cur = conn.cursor()
    
    cur.execute("SELECT COUNT(*) FROM products")
    total_prods = cur.fetchone()[0]
    
    cur.execute("SELECT SUM(current_stock) FROM inventory")
    total_stock = cur.fetchone()[0]
    
    cur.execute("""
        SELECT 
            COUNT(DISTINCT order_id),
            COUNT(DISTINCT product_id),
            SUM(quantity),
            SUM(order_amount)
        FROM orders
    """)
    total_orders, prods_with_sales, total_units, total_rev = cur.fetchone()
    print(f"DB Ground Truth:")
    print(f"  Products: {total_prods}")
    print(f"  Products with Sales: {prods_with_sales}")
    print(f"  Zero-Order Products: {total_prods - prods_with_sales}")
    print(f"  Distinct Orders: {total_orders}")
    print(f"  Total Units Sold: {total_units}")
    print(f"  Total Gross Sales: INR {total_rev:,.2f}")
    print(f"  Total Inventory Stock: {total_stock:,} units")

    # Check ABC Analysis API
    status, abc = api_get("/demand/abc-analysis")
    print(f"\nAPI /demand/abc-analysis (Status {status}):")
    print(f"Total skus: {abc.get('total_skus')}, Total revenue: INR {abc.get('total_revenue'):,.2f}")
    classes = abc.get("classes", {})
    for k in ["A", "B", "C"]:
        c = classes.get(k, {})
        print(f"  Class {k}: count={c.get('sku_count')}, rev=INR {c.get('total_revenue'):,.2f}, rev_pct={c.get('revenue_percentage')}%, units={c.get('total_units_sold')}")
    
    # Check Zero Demand API
    status, zd = api_get("/demand/zero-demand")
    print(f"\nAPI /demand/zero-demand (Status {status}):")
    print(f"  Zero demand count: {zd.get('zero_demand_sku_count')} ({zd.get('zero_demand_percentage')}%)")
    print(f"  Dormant stock units: {zd.get('total_inventory_units_held'):,}")
    print(f"  Retail value exposure: INR {zd.get('total_retail_inventory_value_exposure'):,.2f}")
    print(f"  Valuation type description: {zd.get('valuation_type')}")

    # Check Risk Overview API
    status, ro = api_get("/inventory/risk/overview")
    print(f"\nAPI /inventory/risk/overview (Status {status}):")
    print(f"  Total skus: {ro.get('total_skus')}")
    print(f"  Low stock count (< reorder_level): {ro.get('low_stock_skus')} ({ro.get('low_stock_percentage')}%)")
    print(f"  Reorder required (< 2 * reorder_level): {ro.get('reorder_required_skus')} ({ro.get('reorder_required_percentage')}%)")
    print(f"  Total replenishment units needed: {ro.get('total_required_replenishment_units'):,}")
    print(f"  Priority distribution: {ro.get('replenishment_priority_distribution')}")
    svi_stats = ro.get('stockout_vulnerability_stats', {})
    print(f"  SVI stats: mean={svi_stats.get('mean_svi')}, median={svi_stats.get('median_svi')}, max={svi_stats.get('max_svi')}")

    # Inspect Products API default
    status, prods_default = api_get("/demand/products")
    print(f"\nAPI /demand/products default (Status {status}):")
    print(f"  total_count={prods_default.get('total_count')}, returned_count={prods_default.get('returned_count')}, page={prods_default.get('page')}, page_size={prods_default.get('page_size')}, total_pages={prods_default.get('total_pages')}")
    
    # Fetch all products (limit=750)
    status, prods_all = api_get("/demand/products?limit=750")
    all_items = prods_all.get("items", [])
    print(f"\nFetched all 750 SKUs via limit=750 (Status {status}, count={len(all_items)})")

    # Aggregate all 750 SKUs
    abc_counts = defaultdict(int)
    abc_revs = defaultdict(float)
    abc_units = defaultdict(int)
    tier_counts = defaultdict(int)
    tier_revs = defaultdict(float)
    tier_units = defaultdict(int)
    prio_counts = defaultdict(int)

    for p in all_items:
        cls = p.get("abc_classification")
        rev = p.get("total_gross_revenue", 0.0)
        units = p.get("total_units_sold", 0)
        tier = p.get("demand_tier")
        prio = p.get("replenishment_priority")
        
        abc_counts[cls] += 1
        abc_revs[cls] += rev
        abc_units[cls] += units
        
        tier_counts[tier] += 1
        tier_revs[tier] += rev
        tier_units[tier] += units
        
        prio_counts[prio] += 1

    print("\nAggregating all 750 SKUs from /demand/products endpoint:")
    print("ABC Stratification (from items):")
    for c in ["A", "B", "C"]:
        print(f"  Class {c}: SKUs={abc_counts[c]}, Revenue=INR {abc_revs[c]:,.2f}, Units={abc_units[c]}")
    print(f"  Sum of ABC Revenue: INR {sum(abc_revs.values()):,.2f}")
    print(f"  Sum of ABC Units: {sum(abc_units.values())}")
    print(f"  Sum of ABC SKUs: {sum(abc_counts.values())}")
    
    print("\nDemand Tiers (from items):")
    for t in ["Zero", "Low", "Moderate", "High"]:
        print(f"  {t}: SKUs={tier_counts[t]}, Revenue=INR {tier_revs[t]:,.2f}, Units={tier_units[t]}")
    print(f"  Sum of Tiers SKUs: {sum(tier_counts.values())}")

    print("\nSCM Priorities (from items):")
    for pr, cnt in sorted(prio_counts.items()):
        print(f"  {pr}: {cnt}")
    print(f"  Sum of Priority SKUs: {sum(prio_counts.values())}")

    print("\n" + "=" * 70)
    print("2. SEARCH & COMPOSABLE FILTER TESTS")
    print("=" * 70)
    
    searches = [
        ("Yoga", "Product name match 'Yoga'"),
        ("10001", "Exact product_id match '10001'"),
        ("Badminton Racket", "Exact product name match"),
        ("badminton", "Case-insensitive product name"),
        ("NONEXISTENT_SKU_XYZ", "No match search"),
    ]
    for s, desc in searches:
        st, res = api_get(f"/demand/products?search={urllib.parse.quote(s)}")
        print(f"Search [{desc}] ('{s}'): status={st}, total_count={res.get('total_count')}, returned={res.get('returned_count')}")

    test_filters = [
        ("category=Yoga", "Category Yoga (65)"),
        ("brand=Domyos", "Brand Domyos (77)"),
        ("brand=Perfly", "Brand Perfly (66)"),
        ("demand_tier=High", "Tier High (56)"),
        ("demand_tier=Zero", "Tier Zero (265)"),
        ("abc_class=A", "ABC A (216)"),
        ("abc_class=B", "ABC B (129)"),
        ("abc_class=C", "ABC C (405)"),
        ("is_low_stock=true", "Low Stock True (91)"),
        ("reorder_required=true", "Reorder Required True (202)"),
        ("priority=CRITICAL_EXPEDITE", "Priority CRITICAL_EXPEDITE (26)"),
        ("priority=REORDER_STANDARD", "Priority REORDER_STANDARD (65)"),
        ("priority=HEALTHY", "Priority HEALTHY (74)"),
        ("priority=OVERSTOCKED", "Priority OVERSTOCKED (347)"),
        ("priority=ZERO_DEMAND_REVIEW", "Priority ZERO_DEMAND_REVIEW (238)"),
        ("category=Running&brand=Kalenji", "Running + Kalenji (6)"),
        ("category=Camping&demand_tier=High", "Camping + High (7)"),
        ("abc_class=A&priority=CRITICAL_EXPEDITE", "ABC A + Critical Expedite (12)"),
        ("demand_tier=Zero&abc_class=C", "Tier Zero + ABC C (265)"),
    ]
    for q, desc in test_filters:
        st, res = api_get(f"/demand/products?{q}")
        print(f"Filter [{desc}]: status={st}, total_count={res.get('total_count')}")

    print("\n" + "=" * 70)
    print("3. SORTING TESTS (ASC & DESC)")
    print("=" * 70)
    sort_fields = [
        ("revenue", "total_gross_revenue"),
        ("units", "total_units_sold"),
        ("orders", "total_orders"),
        ("stock", "current_stock"),
        ("price", "price"),
        ("rating", "rating"),
        ("svi", "stockout_vulnerability_index"),
        ("replenishment", "required_replenishment_units"),
    ]
    for param_name, prop_name in sort_fields:
        for sdir in ["desc", "asc"]:
            st, res = api_get(f"/demand/products?sort_by={param_name}&sort_dir={sdir}&page=1&page_size=5")
            items = res.get("items", [])
            vals = [it.get(prop_name) for it in items]
            print(f"Sort [{param_name} {sdir}]: top 5 = {vals}")

    print("\n" + "=" * 70)
    print("4. API ROBUSTNESS, INJECTION & ERROR BOUNDARIES")
    print("=" * 70)
    robustness_tests = [
        ("sort_by=invalid_column", "Invalid sort field rejected / defaulted"),
        ("sort_dir=sideways", "Invalid sort direction defaulted"),
        ("page=0", "Invalid page 0 (min 1)"),
        ("page=-5", "Negative page"),
        ("page=999", "Out of bounds page 999 (returns empty items list)"),
        ("page_size=0", "Invalid page size 0"),
        ("page_size=-1", "Negative page size"),
        ("page_size=9999", "Exceeding max page size"),
        ("demand_tier=NONEXISTENT_TIER", "Invalid tier returns 0 items"),
    ]
    for q, desc in robustness_tests:
        st, res = api_get(f"/demand/products?{q}")
        snippet = str(res)[:100].replace("\n", " ")
        print(f"Robustness [{desc}] ({q}): status={st}, snippet: {snippet}")

    print("\n" + "=" * 70)
    print("5. WHAT-IF SIMULATOR PREDICTION API")
    print("=" * 70)
    # Valid prediction payload matching DemandTierPredictionRequest schema
    valid_payload = {
        "sport_category": "Running",
        "brand": "Kalenji",
        "price": 2499.0,
        "discount_pct": 5.0,
        "rating": 4.2
    }
    st, pred_res = api_post("/intelligence/predict/demand-tier", valid_payload)
    print(f"Valid predict: status={st}")
    print(f"  model_name={pred_res.get('model_name')}, is_experimental={pred_res.get('is_experimental')}")
    print(f"  predicted_tier={pred_res.get('predicted_tier')}, probabilities={pred_res.get('tier_probabilities')}")
    print(f"  governance warning={pred_res.get('warning')}")

    # Invalid prediction payload (missing sport_category and negative price)
    invalid_payload = {
        "brand": "Kalenji",
        "price": -50.0
    }
    st, err_res = api_post("/intelligence/predict/demand-tier", invalid_payload)
    print(f"\nInvalid predict: status={st}, err={str(err_res)[:120]}")

    print("\n" + "=" * 70)
    print("6. 5-CONDITION SKU INSPECTION & MODAL DATA VALIDATION")
    print("=" * 70)
    sku_queries = {
        "1. High-Demand SKU": "demand_tier=High&sort_by=orders&sort_dir=desc",
        "2. Zero-Demand SKU": "demand_tier=Zero&sort_by=stock&sort_dir=desc",
        "3. Low-Stock SKU": "is_low_stock=true&sort_by=svi&sort_dir=desc",
        "4. Reorder-Required SKU": "reorder_required=true&sort_by=replenishment&sort_dir=desc",
        "5. Overstocked SKU": "priority=OVERSTOCKED&sort_by=stock&sort_dir=desc",
    }
    for condition, query in sku_queries.items():
        st, res = api_get(f"/demand/products?{query}&page=1&page_size=1")
        items = res.get("items", [])
        if items:
            p = items[0]
            print(f"\n--- {condition} ---")
            print(f"Product: #{p.get('product_id')} - {p.get('product_name')} | {p.get('sport_category')} | {p.get('brand')}")
            print(f"Commercials: Price=INR {p.get('price')}, Rating={p.get('rating')}, Orders={p.get('total_orders')}, Units={p.get('total_units_sold')}, Revenue=INR {p.get('total_gross_revenue'):,.2f}")
            print(f"Classifications: Demand Tier={p.get('demand_tier')}, ABC Class={p.get('abc_classification')}, Priority={p.get('replenishment_priority')}")
            print(f"SCM Health: Stock={p.get('current_stock')}, Reorder Level={p.get('reorder_level')}, LowStock={p.get('is_low_stock')}, Gap={p.get('stock_gap')}, Replenish={p.get('required_replenishment_units')}, SVI={p.get('stockout_vulnerability_index')}, DOI={p.get('days_of_inventory_supply')} ({p.get('doi_status')})")

if __name__ == "__main__":
    run_qa()
