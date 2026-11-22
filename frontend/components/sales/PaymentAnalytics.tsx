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

const WARM_PAYMENT_COLORS = ['#526044', '#7E8F6A', '#CAD8C5', '#DCD4C5', '#C88E72', '#B58A63'];

export default function PaymentAnalytics() {
  const { data, loading, error, refetch } = useApiData<PaymentMethodSalesItem[]>(fetchPaymentMethods);

  if (loading) return <ChartSkeleton />;
  if (error) return <ErrorState message={error} onRetry={refetch} />;
  if (!data || data.length === 0) return null;

  const sorted = [...data].sort((a, b) => b.gross_sales - a.gross_sales);

  return (
    <div className="bg-white border border-[#E2DDD2] rounded-xl p-6 shadow-[0_1px_3px_rgba(51,56,49,0.04)] flex flex-col justify-between h-full">
      <div>
        <SectionHeader 
          title="Payment Channels" 
          description="Order volume and sales across 6 payment gateways" 
        />

        <div className="h-52 my-3">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={sorted}
                dataKey="gross_sales"
                nameKey="payment_method"
                cx="50%"
                cy="50%"
                innerRadius={55}
                outerRadius={82}
                paddingAngle={3}
                isAnimationActive={false}
              >
                {sorted.map((_, index) => (
                  <Cell 
                    key={`cell-${index}`} 
                    fill={WARM_PAYMENT_COLORS[index % WARM_PAYMENT_COLORS.length]} 
                    stroke="#FFFFFF"
                    strokeWidth={2}
                  />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{
                  backgroundColor: '#FFFFFF',
                  border: '1px solid #E2DDD2',
                  borderRadius: '8px',
                  fontSize: '12px',
                  boxShadow: '0 4px 12px rgba(51, 56, 49, 0.08)',
                  color: '#333831',
                }}
                formatter={(value, name, props) => {
                  const item = props.payload as PaymentMethodSalesItem;
                  const aov = item.orders > 0 ? item.gross_sales / item.orders : 0;
                  return [
                    <div key="tooltip" className="space-y-1">
                      <p className="font-semibold text-[#333831]">{formatCurrency(Number(value))}</p>
                      <p className="text-xs text-[#787D74]">
                        Orders: <span className="text-[#333831] font-medium">{formatNumber(item.orders)}</span> ({formatPercent(item.percentage_contribution)})
                      </p>
                      <p className="text-xs text-[#787D74]">
                        Avg Ticket: <span className="text-[#526044] font-medium">{formatCurrency(aov)}</span>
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
      <div className="grid grid-cols-2 gap-2 pt-3 border-t border-[#EDE8DF] text-xs">
        {sorted.map((item, idx) => {
          const aov = item.orders > 0 ? item.gross_sales / item.orders : 0;
          return (
            <div key={item.payment_method} className="flex items-center gap-2 p-2 rounded-lg bg-[#F7F6F0] border border-[#EAE6DC]">
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0"
                style={{ backgroundColor: WARM_PAYMENT_COLORS[idx % WARM_PAYMENT_COLORS.length] }}
              />
              <div className="min-w-0 flex-1">
                <div className="flex justify-between items-center">
                  <span className="font-medium text-[#333831] truncate">{item.payment_method}</span>
                  <span className="text-[#526044] font-semibold">{formatPercent(item.percentage_contribution)}</span>
                </div>
                <div className="flex justify-between text-[11px] text-[#787D74] mt-0.5">
                  <span>{formatNumber(item.orders)} orders</span>
                  <span className="font-mono">AOV {formatCurrency(aov)}</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
