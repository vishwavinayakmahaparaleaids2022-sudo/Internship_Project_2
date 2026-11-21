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
  iconColor = 'text-blue-400',
}: KPICardProps) {
  return (
    <div className="bg-slate-800/60 border border-slate-700/50 rounded-xl p-5 hover:border-slate-600/60 transition-colors group">
      <div className="flex items-start justify-between mb-3">
        <p className="text-xs font-medium text-slate-400 uppercase tracking-wider">
          {label}
        </p>
        <div
          className={`p-2 rounded-lg bg-slate-700/40 group-hover:bg-slate-700/60 transition-colors ${iconColor}`}
        >
          <Icon className="w-4 h-4" />
        </div>
      </div>
      <p className="text-2xl font-bold text-slate-100 tracking-tight mb-1">
        {value}
      </p>
      {context && (
        <p className="text-xs text-slate-500">{context}</p>
      )}
    </div>
  );
}
