'use client';

import { useState, useEffect } from 'react';
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import {
  ShieldAlert,
  AlertTriangle,
  CheckCircle2,
  Package,
  ClockAlert,
} from 'lucide-react';
import SectionHeader from '@/components/ui/SectionHeader';
import { ChartSkeleton } from '@/components/ui/LoadingSkeleton';
import ErrorState from '@/components/ui/ErrorState';
import { formatNumber, formatCurrencyCompact, formatPercent } from '@/lib/utils/formatting';
import { fetchInventoryValuation } from '@/lib/api/inventory';
import type { InventoryValuationResponse, ValuationPriorityItem } from '@/types/api';

const PRIORITY_CONFIG: Record<
  string,
  {
    name: string;
    chartColor: string;
    badgeBg: string;
    icon: React.ComponentType<{ className?: string }>;
    desc: string;
  }
> = {
  CRITICAL_EXPEDITE: {
    name: 'Critical Expedite',
    chartColor: '#C88E72', // Soft Terracotta
    badgeBg: 'bg-[#FBF1EC] text-[#9A4B2C] border-[#E8C2B3]',
    icon: ShieldAlert,
    desc: 'Severe stock deficit (<50% reorder point) on active-sales SKUs.',
  },
  REORDER_STANDARD: {
    name: 'Standard Reorder',
    chartColor: '#B58A63', // Clay / Ochre
    badgeBg: 'bg-[#F9F5EC] text-[#7A5B30] border-[#E5D7B8]',
    icon: AlertTriangle,
    desc: 'Stock below reorder safety point; restock recommended.',
  },
  HEALTHY: {
    name: 'Healthy Stock',
    chartColor: '#526044', // Deep Olive
    badgeBg: 'bg-[#E8EDE4] text-[#526044] border-[#CAD8C5]',
    icon: CheckCircle2,
    desc: 'Optimal inventory buffer with active turnover and balanced coverage.',
  },
  OVERSTOCKED: {
    name: 'Overstocked Buffer',
    chartColor: '#A5BAA0', // Eucalyptus
    badgeBg: 'bg-[#F0F4EE] text-[#4A5D44] border-[#CAD8C5]',
    icon: Package,
    desc: 'Excess inventory (>180d supply & stock > 2× reorder point).',
  },
  ZERO_DEMAND_REVIEW: {
    name: 'Zero-Demand Review',
    chartColor: '#787D74', // Muted Grey
    badgeBg: 'bg-[#F4F3F0] text-[#52564E] border-[#D8D4CC]',
    icon: ClockAlert,
    desc: 'Zero customer purchases in 243 days with capital tied up in stock.',
  },
};

interface TooltipPayloadItem {
  name: string;
  value: number;
  payload: ValuationPriorityItem;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: TooltipPayloadItem[];
}

function CustomTooltip({ active, payload }: CustomTooltipProps) {
  if (!active || !payload || !payload.length) return null;
  const d = payload[0].payload;
  const cfg = PRIORITY_CONFIG[d.priority] || PRIORITY_CONFIG.HEALTHY;
  const skuPct = (d.sku_count / 750) * 100;

  return (
    <div className="bg-white border border-[#E2DDD2] p-3 rounded-xl shadow-xl text-xs space-y-1.5 text-[#333831]">
      <p className="font-bold flex items-center gap-1.5">
        <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: cfg.chartColor }} />
        {cfg.name}
      </p>
      <div className="space-y-0.5 text-[#787D74]">
        <p>SKUs: <span className="font-semibold text-[#333831]">{d.sku_count}</span> ({formatPercent(skuPct)})</p>
        <p>Stock Units: <span className="font-semibold text-[#333831]">{formatNumber(d.stock_units)}</span> ({formatPercent(d.stock_percentage)})</p>
        <p>Retail Value: <span className="font-semibold text-[#526044]">{formatCurrencyCompact(d.retail_value)}</span> ({formatPercent(d.retail_value_percentage)})</p>
      </div>
    </div>
  );
}

export default function StockHealthDistribution() {
  const [data, setData] = useState<InventoryValuationResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchInventoryValuation();
      setData(res);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load stock health valuation');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  if (loading) return <ChartSkeleton />;
  if (error) return <ErrorState message={error} onRetry={loadData} />;
  if (!data) return null;

  const chartData = data.by_scm_priority.map((p) => ({
    ...p,
    name: PRIORITY_CONFIG[p.priority]?.name || p.priority,
    value: p.sku_count,
    color: PRIORITY_CONFIG[p.priority]?.chartColor || '#787D74',
  }));

  return (
    <div className="bg-white border border-[#E2DDD2] rounded-xl p-6 shadow-[0_1px_3px_rgba(51,56,49,0.04)]">
      <SectionHeader
        title="Stock Health & SCM Priority Matrix"
        description="Deterministic 5-tier classification based on physical stock, reorder levels, and daily demand velocity"
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center mt-4">
        {/* Donut Chart */}
        <div className="lg:col-span-5 h-72 relative">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={chartData}
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="50%"
                innerRadius={68}
                outerRadius={100}
                paddingAngle={3}
                isAnimationActive={false}
              >
                {chartData.map((entry) => (
                  <Cell
                    key={entry.priority}
                    fill={entry.color}
                    stroke="#FFFFFF"
                    strokeWidth={2}
                    className="cursor-pointer transition-opacity"
                    opacity={hoveredKey && hoveredKey !== entry.priority ? 0.35 : 1}
                    onMouseEnter={() => setHoveredKey(entry.priority)}
                    onMouseLeave={() => setHoveredKey(null)}
                  />
                ))}
              </Pie>
              <Tooltip content={<CustomTooltip />} />
            </PieChart>
          </ResponsiveContainer>
          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
            <span className="text-xs text-[#787D74] uppercase tracking-wider font-medium">Catalog SKUs</span>
            <span className="text-xl font-bold text-[#333831]">
              750
            </span>
            <span className="text-[10px] text-[#526044] font-semibold">100% Monitored</span>
          </div>
        </div>

        {/* Priority Breakdown Cards */}
        <div className="lg:col-span-7 space-y-2">
          {data.by_scm_priority.map((p) => {
            const cfg = PRIORITY_CONFIG[p.priority] || PRIORITY_CONFIG.HEALTHY;
            const Icon = cfg.icon;
            const isHovered = hoveredKey === p.priority;
            const skuPct = (p.sku_count / 750) * 100;

            return (
              <div
                key={p.priority}
                onMouseEnter={() => setHoveredKey(p.priority)}
                onMouseLeave={() => setHoveredKey(null)}
                className={`p-3 rounded-xl border transition-all cursor-pointer ${
                  isHovered
                    ? 'bg-[#F7F6F0] border-[#CAD8C5] shadow-xs'
                    : 'bg-[#FAF8F5] border-[#EAE6DC] hover:border-[#CAD8C5]'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${cfg.badgeBg}`}>
                      <Icon className="w-3.5 h-3.5" />
                      {cfg.name}
                    </span>
                    <span className="text-xs text-[#787D74] hidden md:inline truncate max-w-xs">{cfg.desc}</span>
                  </div>
                  <div className="flex items-center gap-3 text-xs font-semibold shrink-0">
                    <span className="text-[#333831]">{p.sku_count} SKUs</span>
                    <span className="text-[#526044]">({formatPercent(skuPct)})</span>
                    <span className="text-[#787D74] font-mono text-[11px] hidden sm:inline">
                      {formatCurrencyCompact(p.retail_value)}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
