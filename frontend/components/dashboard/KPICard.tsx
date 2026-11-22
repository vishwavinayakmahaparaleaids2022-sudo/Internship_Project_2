'use client';

import { type LucideIcon } from 'lucide-react';

interface KPICardProps {
  label: string;
  value: string;
  icon: LucideIcon;
  context?: string;
  iconColor?: string;
}

export default function KPICard({
  label,
  value,
  icon: Icon,
  context,
  iconColor = 'text-[#7E8F6A]',
}: KPICardProps) {
  return (
    <div className="bg-white border border-[#E2DDD2] rounded-xl p-4 sm:p-5 hover:border-[#CAD8C5] shadow-[0_2px_8px_-2px_rgba(51,56,49,0.04)] hover:shadow-[0_4px_16px_-4px_rgba(51,56,49,0.08)] transition-all duration-200 group flex flex-col justify-between">
      <div className="flex items-start justify-between mb-3">
        <p className="text-[11px] font-semibold text-[#787D74] uppercase tracking-wider">
          {label}
        </p>
        <div
          className="p-1.5 rounded-lg bg-[#F7F6F0] group-hover:bg-[#E8EDE4] text-[#7E8F6A] transition-colors"
        >
          <Icon className="w-4 h-4" />
        </div>
      </div>
      <div>
        <p className="text-xl sm:text-2xl font-bold text-[#333831] tracking-tight tabular-nums mb-1">
          {value}
        </p>
        {context && (
          <p className="text-xs text-[#8A8F85] leading-snug">{context}</p>
        )}
      </div>
    </div>
  );
}
