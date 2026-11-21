'use client';

import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
} from 'recharts';
import type { PaymentMethodSalesItem } from '@/types/api';
import { formatCurrency, formatPercent, formatNumber } from '@/lib/utils/formatting';
import { useApiData } from '@/hooks/useApiData';
import { fetchPaymentMethods } from '@/lib/api/analytics';
import SectionHeader from '@/components/ui/SectionHeader';
import { ChartSkeleton } from '@/components/ui/LoadingSkeleton';
import ErrorState from '@/components/ui/ErrorState';

const PAYMENT_COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899', '#6366f1'];

export default function PaymentAnalytics() {
  const { data, loading, error, refetch } = useApiData<PaymentMethodSalesItem[]>(fetchPaymentMethods);

  if (loading) return <ChartSkeleton />;
  if (error) return <ErrorState message={error} onRetry={refetch} />;
  if (!data || data.length === 0) return null;

  const sorted = [...data].sort((a, b) => b.gross_sales - a.gross_sales);

  return (
    <div className="bg-slate-800/60 border border-slate-700/50 rounded-xl p-5 flex flex-col justify-between">
      <div>
        <SectionHeader title="Payment Channel Distribution" />
        <p className="text-xs text-slate-500 mb-4">
          Order volume and gross sales split across 6 payment gateways and collection methods.
        </p>

        <div className="h-52 mb-4">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={sorted}
                dataKey="gross_sales"
                nameKey="payment_method"
                cx="50%"
                cy="50%"
                innerRadius={55}
                outerRadius={85}
                paddingAngle={3}
                isAnimationActive={false}
              >
                {sorted.map((_, index) => (
                  <Cell key={`cell-${index}`} fill={PAYMENT_COLORS[index % PAYMENT_COLORS.length]} />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{
                  backgroundColor: '#1e293b',
                  border: '1px solid #334155',
                  borderRadius: '8px',
                  fontSize: '12px',
                }}
                formatter={(value, name, props) => {
                  const item = props.payload as PaymentMethodSalesItem;
                  const aov = item.orders > 0 ? item.gross_sales / item.orders : 0;
                  return [
                    <div key="tooltip" className="space-y-1">
                      <p className="font-semibold text-slate-100">{formatCurrency(Number(value))}</p>
                      <p className="text-xs text-slate-400">
                        Orders: <span className="text-slate-200 font-medium">{formatNumber(item.orders)}</span> ({formatPercent(item.percentage_contribution)})
                      </p>
                      <p className="text-xs text-slate-400">
                        Avg Ticket: <span className="text-slate-200 font-medium">{formatCurrency(aov)}</span>
                      </p>
                    </div>,
                    String(name),
                  ];
                }}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Structured Payment Method Legend / Breakdown */}
      <div className="grid grid-cols-2 gap-2 pt-3 border-t border-slate-700/40 text-xs">
        {sorted.map((item, idx) => {
          const aov = item.orders > 0 ? item.gross_sales / item.orders : 0;
          return (
            <div key={item.payment_method} className="flex items-center gap-2 p-1.5 rounded bg-slate-900/40">
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0"
                style={{ backgroundColor: PAYMENT_COLORS[idx % PAYMENT_COLORS.length] }}
              />
              <div className="min-w-0 flex-1">
                <div className="flex justify-between items-center">
                  <span className="font-medium text-slate-300 truncate">{item.payment_method}</span>
                  <span className="text-slate-400 font-semibold">{formatPercent(item.percentage_contribution)}</span>
                </div>
                <div className="flex justify-between text-[11px] text-slate-500">
                  <span>{formatNumber(item.orders)} orders</span>
                  <span>AOV: {formatCurrency(aov)}</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
