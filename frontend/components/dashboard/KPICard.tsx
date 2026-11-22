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
    <div className="bg-white border border-[#EDE8DF] rounded-xl p-4 sm:p-5 hover:border-[#CAD8C5] transition-colors duration-200 group flex flex-col justify-between">
      <div className="flex items-start justify-between mb-3">
        <p className="text-[11px] font-medium text-[#9A9E95] uppercase tracking-wider">
          {label}
        </p>
        <Icon className={`w-4 h-4 ${iconColor} opacity-60 group-hover:opacity-100 transition-opacity`} />
      </div>
      <div>
        <p className="text-xl sm:text-2xl font-bold text-[#333831] tracking-tight tabular-nums mb-0.5">
          {value}
        </p>
        {context && (
          <p className="text-[11px] text-[#9A9E95] leading-snug">{context}</p>
        )}
      </div>
    </div>
  );
}
