'use client';

interface PageHeaderProps {
  title: string;
  description?: string;
  status?: 'connected' | 'disconnected' | 'loading';
  statusLabel?: string;
}

export default function PageHeader({
  title,
  description,
  status,
  statusLabel,
}: PageHeaderProps) {
  return (
    <div className="mb-8">
      <div className="flex items-center gap-3 mb-1">
        <h1 className="text-2xl font-bold text-slate-100 tracking-tight">
          {title}
        </h1>
        {status && (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full bg-slate-800/60 border border-slate-700/50">
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                status === 'connected'
                  ? 'bg-emerald-400 animate-pulse'
                  : status === 'loading'
                  ? 'bg-amber-400 animate-pulse'
                  : 'bg-red-400'
              }`}
            />
            <span className="text-slate-400">
              {statusLabel || status}
            </span>
          </span>
        )}
      </div>
      {description && (
        <p className="text-sm text-slate-400 max-w-2xl">{description}</p>
      )}
    </div>
  );
}
