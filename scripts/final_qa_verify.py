import urllib.request
import urllib.error
import json
import time

def check_url(url, is_json=False):
    start = time.time()
    try:
        req = urllib.request.Request(url, headers={"User-Agent": "FinalQA/1.0"})
        with urllib.request.urlopen(req, timeout=5) as res:
            elapsed = round((time.time() - start) * 1000, 2)
            code = res.status
            content = res.read().decode("utf-8")
            data = json.loads(content) if is_json else None
            return {"url": url, "status": code, "time_ms": elapsed, "ok": True, "data": data}
    except Exception as e:
        elapsed = round((time.time() - start) * 1000, 2)
        return {"url": url, "status": getattr(e, "code", 0), "time_ms": elapsed, "ok": False, "error": str(e)}

print("=" * 70)
print("1. FRONTEND ROUTE VERIFICATION")
print("=" * 70)

frontend_routes = [
    "http://localhost:3000/",
    "http://localhost:3000/sales",
    "http://localhost:3000/products",
    "http://localhost:3000/customers",
    "http://localhost:3000/inventory",
    "http://localhost:3000/shipping",
    "http://localhost:3000/returns",
    "http://localhost:3000/intelligence",
]

for r in frontend_routes:
    res = check_url(r)
    status_str = "OK" if res["ok"] and res["status"] == 200 else f"FAILED ({res['status']})"
    print(f"{r.replace('http://localhost:3000', '') or '/':<18} -> {status_str} in {res['time_ms']}ms")

print("\n" + "=" * 70)
print("2. BACKEND API VERIFICATION & DATA CONSISTENCY")
print("=" * 70)

backend_endpoints = [
    ("Executive Overview", "http://127.0.0.1:8000/api/v1/analytics/overview"),
    ("Sales Monthly Trend", "http://127.0.0.1:8000/api/v1/analytics/sales/monthly"),
    ("Sales Category", "http://127.0.0.1:8000/api/v1/analytics/sales/category"),
    ("Sales Top Products", "http://127.0.0.1:8000/api/v1/analytics/sales/top-products?limit=10"),
    ("Sales Payment Methods", "http://127.0.0.1:8000/api/v1/analytics/sales/payment-methods"),
    ("Demand Products (Catalog)", "http://127.0.0.1:8000/api/v1/demand/products?limit=10"),
    ("Demand ABC Analysis", "http://127.0.0.1:8000/api/v1/demand/abc-analysis"),
    ("Customer Overview", "http://127.0.0.1:8000/api/v1/analytics/customers/overview"),
    ("Customer Value Tiers", "http://127.0.0.1:8000/api/v1/analytics/customers/value-tiers"),
    ("Customer Recency", "http://127.0.0.1:8000/api/v1/analytics/customers/recency"),
    ("Customer List", "http://127.0.0.1:8000/api/v1/analytics/customers/list?page=1&page_size=10"),
    ("Customer Detail 20001", "http://127.0.0.1:8000/api/v1/analytics/customers/20001"),
    ("Inventory Overview", "http://127.0.0.1:8000/api/v1/analytics/inventory/overview"),
    ("Inventory Category", "http://127.0.0.1:8000/api/v1/analytics/inventory/category"),
    ("Inventory Brands", "http://127.0.0.1:8000/api/v1/analytics/inventory/brands"),
    ("Inventory Valuation", "http://127.0.0.1:8000/api/v1/analytics/inventory/valuation"),
    ("Inventory Low-Stock", "http://127.0.0.1:8000/api/v1/analytics/inventory/low-stock?limit=10"),
    ("Inventory SKU 10001", "http://127.0.0.1:8000/api/v1/analytics/inventory/sku/10001"),
    ("Inventory Risk Overview", "http://127.0.0.1:8000/api/v1/inventory/risk/overview"),
    ("Inventory Replenishment", "http://127.0.0.1:8000/api/v1/inventory/replenishment?limit=10"),
    ("Intelligence Status", "http://127.0.0.1:8000/api/v1/intelligence/status"),
]

data_store = {}
for name, url in backend_endpoints:
    res = check_url(url, is_json=True)
    status_str = f"200 OK ({res['time_ms']}ms)" if res["ok"] else f"FAILED: {res.get('error')}"
    print(f"{name:<28} -> {status_str}")
    if res["ok"] and res["data"]:
        data_store[name] = res["data"]

print("\n" + "=" * 70)
print("3. CROSS-MODULE CONSISTENCY INVARIANTS")
print("=" * 70)

inv_ov = data_store.get("Inventory Overview", {})
cust_ov = data_store.get("Customer Overview", {})
exec_ov = data_store.get("Executive Overview", {})
val_ov = data_store.get("Inventory Valuation", {})

print(f"Total Catalog SKUs: {inv_ov.get('total_skus')} (Expected: 750)")
print(f"Total Physical Stock: {inv_ov.get('total_stock_units')} (Expected: 93869)")
print(f"Immediate Stock Gap: {inv_ov.get('immediate_stock_gap')} (Expected: 1633) [Dynamic API check]")
print(f"Replenishment Requirement: {inv_ov.get('total_reorder_units_needed')} (Expected: 7635)")
print(f"Low Stock SKUs: {inv_ov.get('low_stock_sku_count')} (Expected: 91)")
print(f"Active Stockouts: {inv_ov.get('out_of_stock_count')} (Expected: 0)")

print(f"Total Customer Accounts: {cust_ov.get('total_customers')} (Expected: 750)")
print(f"Total Catalog Sales Revenue: INR {cust_ov.get('total_spend', 0.0):,.2f} (Expected: INR 14,519,959.00)")
print(f"Average Order Value: INR {cust_ov.get('average_spend', 0.0):,.2f} (Expected: INR 19,359.95)")

print(f"Retail Inventory Exposure: INR {val_ov.get('total_retail_inventory_value'):,.2f} (Expected: INR 611,330,232.00)")

prio_map = {p["priority"]: p for p in val_ov.get("by_scm_priority", [])}
print(f"SCM Overstocked Units: {prio_map.get('OVERSTOCKED', {}).get('stock_units')} (Expected: 54602)")
print(f"SCM Zero-Demand Units: {prio_map.get('ZERO_DEMAND_REVIEW', {}).get('stock_units')} (Expected: 32397)")
print(f"SCM Healthy Units: {prio_map.get('HEALTHY', {}).get('stock_units')} (Expected: 4682)")
print(f"SCM Reorder Standard Units: {prio_map.get('REORDER_STANDARD', {}).get('stock_units')} (Expected: 1877)")
print(f"SCM Critical Expedite Units: {prio_map.get('CRITICAL_EXPEDITE', {}).get('stock_units')} (Expected: 311)")

abc_map = {a["abc_tier"]: a for a in val_ov.get("by_abc_tier", [])}
print(f"ABC Class A SKUs: {abc_map.get('A', {}).get('sku_count')} (Expected: 216)")
print(f"ABC Class B SKUs: {abc_map.get('B', {}).get('sku_count')} (Expected: 129)")
print(f"ABC Class C SKUs: {abc_map.get('C', {}).get('sku_count')} (Expected: 405)")
