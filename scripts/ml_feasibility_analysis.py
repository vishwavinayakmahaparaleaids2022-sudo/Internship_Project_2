import sqlite3
import sys
from pathlib import Path
import pandas as pd
import numpy as np

PROJECT_ROOT = Path(__file__).resolve().parent.parent
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

DB_PATH = PROJECT_ROOT / "data" / "database" / "sports_retail.db"
conn = sqlite3.connect(str(DB_PATH))

print('=== 1. SHIPPING DELAY INVESTIGATION ===')
df_ship = pd.read_sql_query('''
    SELECT o.order_id, o.order_date, o.order_status, o.order_amount, o.quantity, 
           p.sport_category, p.brand, p.price,
           c.location, c.customer_segment, c.customer_profile,
           s.shipping_method, s.shipping_cost, s.delivery_location, 
           s.expected_delivery_date, s.actual_delivery_date, s.delivery_delay_days, s.delay_prediction
    FROM orders o
    JOIN shipping s ON o.order_id = s.order_id
    JOIN products p ON o.product_id = p.product_id
    JOIN customers c ON o.customer_id = c.customer_id
''', conn)

print('Total shipping rows:', len(df_ship))
print('Delivered rows count:', (df_ship['order_status'] == 'Delivered').sum())
delivered = df_ship[df_ship['order_status'] == 'Delivered'].copy()
print('Delivered delay days distribution:')
print(delivered['delivery_delay_days'].value_counts().sort_index().to_dict())
print('Delivered binary delay (Delay > 0):')
delay_binary = (delivered['delivery_delay_days'] > 0).value_counts(normalize=True)
print(delay_binary.to_dict())
print('Delivered delay_prediction distribution:')
print(delivered['delay_prediction'].value_counts().to_dict())

# Correlation with features for delivered orders
delivered['is_delayed'] = (delivered['delivery_delay_days'] > 0).astype(int)
print('\nDelay rate by Shipping Method (Delivered):')
print(delivered.groupby('shipping_method')['is_delayed'].agg(['count', 'mean']))

print('\nDelay rate by Location (Delivered):')
print(delivered.groupby('delivery_location')['is_delayed'].agg(['count', 'mean']))

print('\n=== 2. SALES DATA & TIME HORIZON ===')
df_orders = pd.read_sql_query('SELECT order_id, order_date, order_amount, quantity FROM orders', conn)
df_orders['order_date'] = pd.to_datetime(df_orders['order_date'])
daily_orders = df_orders.groupby('order_date').agg({'order_id': 'count', 'order_amount': 'sum', 'quantity': 'sum'})
print('Date range:', df_orders['order_date'].min(), 'to', df_orders['order_date'].max())
total_days = (df_orders['order_date'].max() - df_orders['order_date'].min()).days + 1
print('Total days in span:', total_days)
print('Days with at least 1 order:', len(daily_orders))
print('Daily orders summary:\n', daily_orders['order_id'].describe().to_dict())
print('Daily sales (INR) summary:\n', daily_orders['order_amount'].describe().to_dict())

# Monthly aggregation
df_orders['month'] = df_orders['order_date'].dt.to_period('M')
monthly_sales = df_orders.groupby('month').agg({'order_id': 'count', 'quantity': 'sum', 'order_amount': 'sum'})
print('\nMonthly sales table (8 records):')
print(monthly_sales)

print('\n=== 3. PRODUCT DEMAND SPARSITY ===')
df_prod_orders = pd.read_sql_query('''
    SELECT p.product_id, p.product_name, p.sport_category, p.brand, p.price, p.discount_pct, p.rating,
           COUNT(o.order_id) as total_orders,
           COALESCE(SUM(o.quantity), 0) as total_units_sold,
           COALESCE(SUM(o.order_amount), 0) as total_revenue
    FROM products p
    LEFT JOIN orders o ON p.product_id = o.product_id
    GROUP BY p.product_id
''', conn)
total_prods = len(df_prod_orders)
zero_orders = (df_prod_orders['total_orders'] == 0).sum()
one_order = (df_prod_orders['total_orders'] == 1).sum()
two_orders = (df_prod_orders['total_orders'] == 2).sum()
three_plus = (df_prod_orders['total_orders'] >= 3).sum()
print(f'Total products: {total_prods}')
print(f'Products with 0 orders: {zero_orders} ({zero_orders/total_prods*100:.2f}%)')
print(f'Products with 1 order:  {one_order} ({one_order/total_prods*100:.2f}%)')
print(f'Products with 2 orders: {two_orders} ({two_orders/total_prods*100:.2f}%)')
print(f'Products with >=3 ord:  {three_plus} ({three_plus/total_prods*100:.2f}%)')
print('Max orders for a single product:', df_prod_orders['total_orders'].max())
print('Total units sold distribution across 750 SKUs:\n', df_prod_orders['total_units_sold'].describe().to_dict())

# Category demand aggregation
cat_demand = df_prod_orders.groupby('sport_category').agg({
    'product_id': 'count',
    'total_orders': 'sum',
    'total_units_sold': 'sum',
    'total_revenue': 'sum'
}).rename(columns={'product_id': 'sku_count'})
print('\nCategory demand aggregation (15 categories):')
print(cat_demand)

print('\n=== 4. INVENTORY REQUIREMENT LOGIC ===')
df_inv = pd.read_sql_query('SELECT * FROM inventory', conn)
formula_calc = (df_inv['reorder_level'] * 2 - df_inv['current_stock']).clip(lower=0)
matches_formula = (df_inv['future_inventory_requirement'] == formula_calc).all()
print('Does future_inventory_requirement match max(0, 2*reorder_level - current_stock) 100%?', matches_formula)
print('Non-zero inventory requirement count:', (df_inv['future_inventory_requirement'] > 0).sum())
print('Summary of future inventory requirement:\n', df_inv['future_inventory_requirement'].describe().to_dict())

print('\n=== 5. RETURN PREDICTION TARGET ===')
status_counts = pd.read_sql_query('SELECT order_status, count(*) as count FROM orders GROUP BY order_status', conn)
print('Orders by status:\n', status_counts.set_index('order_status')['count'].to_dict())
returned_count = df_ship[df_ship['order_status'] == 'Returned'].shape[0]
print(f'Returned orders count: {returned_count} / {len(df_ship)} ({returned_count/len(df_ship)*100:.2f}%)')

# Check correlations with product price, discount, quantity for returns
df_orders_prod = pd.read_sql_query('''
    SELECT o.order_id, o.order_status, o.order_amount, o.quantity, o.payment_method,
           p.sport_category, p.brand, p.price, p.discount_pct, p.rating,
           c.location, c.customer_segment, c.customer_profile
    FROM orders o
    JOIN products p ON o.product_id = p.product_id
    JOIN customers c ON o.customer_id = c.customer_id
''', conn)
df_orders_prod['is_returned'] = (df_orders_prod['order_status'] == 'Returned').astype(int)
print('\nMean price returned vs not returned:')
print(df_orders_prod.groupby('is_returned')[['price', 'discount_pct', 'quantity', 'order_amount']].mean())

conn.close()
