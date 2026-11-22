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
    <div className="bg-slate-900/95 border border-slate-700 p-3 rounded-lg shadow-xl text-xs space-y-1 backdrop-blur-sm">
      <span className="font-semibold text-slate-100">{d.name}</span>
      <div className="pt-1 border-t border-slate-800 text-slate-300 space-y-0.5">
        <p>Catalog SKUs: <span className="font-medium text-slate-100">{d.skus}</span></p>
        <p>
          Physical Stock:{' '}
          <span className={`font-semibold ${metric === 'units' ? 'text-blue-400' : 'text-slate-100'}`}>
            {formatNumber(d.stock)} units ({formatPercent(d.stockPct)})
          </span>
        </p>
        <p>
          Retail Value:{' '}
          <span className={`font-semibold ${metric === 'value' ? 'text-emerald-400' : 'text-slate-100'}`}>
            {formatCurrency(d.retailValue)} ({formatPercent(d.valPct)})
          </span>
        </p>
        <p className="text-amber-400">Low-Stock SKUs: <span className="font-medium">{d.lowStock}</span></p>
      </div>
    </div>
  );
}

export default function InventoryDistribution() {
  const [categories, setCategories] = useState<CategoryInventoryItem[]>([]);
  const [brands, setBrands] = useState<BrandInventoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Toggles
  const [dimension, setDimension] = useState<'category' | 'brand'>('category');
  const [metric, setMetric] = useState<'units' | 'value'>('units');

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
    const rawList = dimension === 'category' ? categories : brands;
    const mapped = rawList.map((item) => {
      const name = 'category' in item ? item.category : item.brand;
      const stock = item.total_stock;
      const retailValue = item.total_retail_value || 0;
      const stockPct = item.stock_percentage || 0;
      const valPct = item.retail_value_percentage || 0;

      return {
        name,
        skus: item.total_skus,
        stock,
        retailValue,
        stockPct,
        valPct,
        lowStock: item.low_stock_skus,
        displayValue: metric === 'units' ? stock : retailValue,
      };
    });

    // Sort descending by displayValue
    return mapped.sort((a, b) => b.displayValue - a.displayValue);
  }, [dimension, metric, categories, brands]);

  if (loading) return <ChartSkeleton />;
  if (error) return <ErrorState message={error} onRetry={loadData} />;

  const isUnits = metric === 'units';
  const barColor = isUnits ? '#3b82f6' : '#10b981';

  return (
    <div className="bg-slate-900/60 border border-slate-800/80 rounded-xl p-5 shadow-sm space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <SectionHeader
            title="Inventory Distribution & Allocation"
            action={
              <span className="text-xs text-slate-400">
                {dimension === 'category' ? '15 Sport Categories' : '10 Portfolio Brands'}
              </span>
            }
          />
          <p className="text-xs text-slate-400 -mt-2">
            Multi-dimensional allocation of physical stock volume and retail capital exposure
          </p>
        </div>

        {/* Dual Control Toggles */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Dimension Toggle: Category vs Brand */}
          <div className="flex items-center p-0.5 rounded-lg bg-slate-800 border border-slate-700/80 text-xs">
            <button
              onClick={() => setDimension('category')}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md transition-colors ${
                dimension === 'category'
                  ? 'bg-blue-600 text-white font-medium shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Category</span>
            </button>
            <button
              onClick={() => setDimension('brand')}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md transition-colors ${
                dimension === 'brand'
                  ? 'bg-blue-600 text-white font-medium shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Building2 className="w-3.5 h-3.5" />
              <span>Brand</span>
            </button>
          </div>

          {/* Metric Toggle: Units vs Value */}
          <div className="flex items-center p-0.5 rounded-lg bg-slate-800 border border-slate-700/80 text-xs">
            <button
              onClick={() => setMetric('units')}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md transition-colors ${
                metric === 'units'
                  ? 'bg-emerald-600 text-white font-medium shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Package className="w-3.5 h-3.5" />
              <span>Stock Units</span>
            </button>
            <button
              onClick={() => setMetric('value')}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md transition-colors ${
                metric === 'value'
                  ? 'bg-emerald-600 text-white font-medium shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <IndianRupee className="w-3.5 h-3.5" />
              <span>Retail Value (₹)</span>
            </button>
          </div>
        </div>
      </div>

      {/* Ranked Horizontal Bar Chart */}
      <div className="h-[420px] w-full pt-3">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={chartData}
            layout="vertical"
            margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" horizontal={false} />
            <XAxis
              type="number"
              stroke="#64748b"
              fontSize={11}
              tickFormatter={(val) => (isUnits ? formatNumber(val) : formatCurrencyCompact(val))}
            />
            <YAxis
              type="category"
              dataKey="name"
              stroke="#94a3b8"
              fontSize={11}
              width={100}
              tickLine={false}
              axisLine={false}
            />
            <Tooltip content={<DistributionTooltip metric={metric} />} />
            <Bar
              dataKey="displayValue"
              fill={barColor}
              radius={[0, 4, 4, 0]}
              barSize={16}
            >
              {chartData.map((_, index) => (
                <Cell
                  key={`cell-${index}`}
                  fill={isUnits ? '#3b82f6' : '#10b981'}
                  opacity={1 - index * 0.03}
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
