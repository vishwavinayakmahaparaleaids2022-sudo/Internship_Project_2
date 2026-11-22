'use client';

import { useState, useEffect, useMemo } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  Cell,
} from 'recharts';
import { Layers, Building2, Package, IndianRupee } from 'lucide-react';
import SectionHeader from '@/components/ui/SectionHeader';
import { ChartSkeleton } from '@/components/ui/LoadingSkeleton';
import ErrorState from '@/components/ui/ErrorState';
import { formatNumber, formatCurrencyCompact, formatPercent, formatCurrency } from '@/lib/utils/formatting';
import { fetchCategoryInventory, fetchBrandInventory } from '@/lib/api/inventory';
import type { CategoryInventoryItem, BrandInventoryItem } from '@/types/api';

interface TooltipPayloadItem {
  value: number;
  payload: {
    name: string;
    skus: number;
    stock: number;
    retailValue: number;
    stockPct: number;
    valPct: number;
    lowStock: number;
  };
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: TooltipPayloadItem[];
  metric: 'units' | 'value';
}

function DistributionTooltip({ active, payload, metric }: CustomTooltipProps) {
  if (!active || !payload || !payload.length) return null;
  const d = payload[0].payload;

  return (
    <div className="bg-white border border-[#E2DDD2] p-3 rounded-xl shadow-xl text-xs space-y-1 text-[#333831]">
      <span className="font-semibold text-[#333831]">{d.name}</span>
      <div className="pt-1 border-t border-[#EDE8DF] text-[#787D74] space-y-0.5">
        <p>Catalog SKUs: <span className="font-medium text-[#333831]">{d.skus}</span></p>
        <p>
          Physical Stock: <span className="font-medium text-[#333831]">{formatNumber(d.stock)} units</span>{' '}
          ({formatPercent(d.stockPct)})
        </p>
        <p>
          Retail Value: <span className="font-semibold text-[#526044]">{formatCurrency(d.retailValue)}</span>{' '}
          ({formatPercent(d.valPct)})
        </p>
        {d.lowStock > 0 && (
          <p className="text-[#C88E72] font-medium">Low Stock SKUs: {d.lowStock}</p>
        )}
      </div>
    </div>
  );
}

const WARM_DIST_COLORS = [
  '#526044', '#5E6D54', '#6A7C64', '#768B74', '#7E8F6A',
  '#8B9B78', '#98A886', '#A5BAA0', '#B2C4AD', '#BFCEBB',
  '#CCC6B8', '#D8D0C5', '#DCD4C5', '#C4BAA9', '#B58A63',
];

export default function InventoryDistribution() {
  const [viewBy, setViewBy] = useState<'category' | 'brand'>('category');
  const [metric, setMetric] = useState<'units' | 'value'>('units');

  const [categories, setCategories] = useState<CategoryInventoryItem[]>([]);
  const [brands, setBrands] = useState<BrandInventoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [catData, brandData] = await Promise.all([
        fetchCategoryInventory(),
        fetchBrandInventory(),
      ]);
      setCategories(catData);
      setBrands(brandData);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load inventory distribution');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const chartData = useMemo(() => {
    if (viewBy === 'category') {
      return categories.map((c) => ({
        name: c.category,
        skus: c.total_skus,
        stock: c.total_stock,
        retailValue: c.total_retail_value || 0,
        stockPct: c.stock_percentage || 0,
        valPct: c.retail_value_percentage || 0,
        lowStock: c.low_stock_skus,
      }));
    } else {
      return brands.map((b) => ({
        name: b.brand,
        skus: b.total_skus,
        stock: b.total_stock,
        retailValue: b.total_retail_value,
        stockPct: b.stock_percentage,
        valPct: b.retail_value_percentage,
        lowStock: b.low_stock_skus,
      }));
    }
  }, [viewBy, categories, brands]);

  if (loading) return <ChartSkeleton />;
  if (error) return <ErrorState message={error} onRetry={loadData} />;

  return (
    <div className="bg-white border border-[#E2DDD2] rounded-xl p-6 shadow-[0_1px_3px_rgba(51,56,49,0.04)]">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#EDE8DF]">
        <SectionHeader
          title="Inventory Distribution (Categories & Brands)"
          description="Physical stock units and retail capital exposure across sport disciplines and brand portfolios"
        />

        <div className="flex flex-wrap items-center gap-2">
          {/* Dimension Toggle */}
          <div className="flex items-center gap-1 bg-[#F7F6F0] p-1 rounded-lg border border-[#EAE6DC] text-xs">
            <button
              onClick={() => setViewBy('category')}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md transition-all ${
                viewBy === 'category'
                  ? 'bg-[#526044] text-white font-semibold shadow-xs'
                  : 'text-[#787D74] hover:text-[#333831] hover:bg-white/60'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Categories (15)</span>
            </button>
            <button
              onClick={() => setViewBy('brand')}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md transition-all ${
                viewBy === 'brand'
                  ? 'bg-[#526044] text-white font-semibold shadow-xs'
                  : 'text-[#787D74] hover:text-[#333831] hover:bg-white/60'
              }`}
            >
              <Building2 className="w-3.5 h-3.5" />
              <span>Brands (10)</span>
            </button>
          </div>

          {/* Metric Toggle */}
          <div className="flex items-center gap-1 bg-[#F7F6F0] p-1 rounded-lg border border-[#EAE6DC] text-xs">
            <button
              onClick={() => setMetric('units')}
              className={`flex items-center gap-1 px-2.5 py-1 rounded-md transition-all ${
                metric === 'units'
                  ? 'bg-[#526044] text-white font-semibold shadow-xs'
                  : 'text-[#787D74] hover:text-[#333831] hover:bg-white/60'
              }`}
            >
              <Package className="w-3.5 h-3.5" />
              <span>Stock Units</span>
            </button>
            <button
              onClick={() => setMetric('value')}
              className={`flex items-center gap-1 px-2.5 py-1 rounded-md transition-all ${
                metric === 'value'
                  ? 'bg-[#526044] text-white font-semibold shadow-xs'
                  : 'text-[#787D74] hover:text-[#333831] hover:bg-white/60'
              }`}
            >
              <IndianRupee className="w-3.5 h-3.5" />
              <span>Retail Value</span>
            </button>
          </div>
        </div>
      </div>

      <div className="h-80 w-full mt-4">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={chartData}
            layout="vertical"
            margin={{ top: 5, right: 20, left: 20, bottom: 5 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#EAE5DB" horizontal={false} />
            <XAxis
              type="number"
              tick={{ fill: '#787D74', fontSize: 11 }}
              axisLine={{ stroke: '#E2DDD2' }}
              tickLine={false}
              tickFormatter={(v: number) =>
                metric === 'units' ? formatNumber(v) : formatCurrencyCompact(v)
              }
            />
            <YAxis
              type="category"
              dataKey="name"
              tick={{ fill: '#333831', fontSize: 11, fontWeight: 500 }}
              axisLine={false}
              tickLine={false}
              width={100}
            />
            <Tooltip content={<DistributionTooltip metric={metric} />} />
            <Bar
              dataKey={metric === 'units' ? 'stock' : 'retailValue'}
              radius={[0, 4, 4, 0]}
              maxBarSize={18}
              isAnimationActive={false}
            >
              {chartData.map((_, index) => (
                <Cell
                  key={`cell-${index}`}
                  fill={WARM_DIST_COLORS[index % WARM_DIST_COLORS.length]}
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
