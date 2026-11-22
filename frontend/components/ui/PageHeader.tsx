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
    <div className="mb-8 animate-fade-in-up">
      <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
        <h1 className="text-2xl sm:text-[28px] font-serif font-bold text-[#333831] tracking-tight leading-tight">
          {title}
        </h1>
        {status && (
          <span className="flex items-center gap-1.5 text-xs text-[#787D74] shrink-0">
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                status === 'connected'
                  ? 'bg-[#7E8F6A]'
                  : status === 'loading'
                  ? 'bg-[#C88E72] animate-pulse'
                  : 'bg-[#B85D43]'
              }`}
            />
            <span>{statusLabel || status}</span>
          </span>
        )}
      </div>
      {description && (
        <p className="text-sm text-[#787D74] mt-1 max-w-2xl leading-relaxed">
          {description}
        </p>
      )}
    </div>
  );
}
