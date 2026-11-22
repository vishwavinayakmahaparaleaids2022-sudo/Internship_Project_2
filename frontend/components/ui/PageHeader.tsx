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
    <div className="mb-6 md:mb-8 pb-4 border-b border-[#E2DDD2]/70">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl sm:text-3xl font-serif font-bold text-[#333831] tracking-tight">
              {title}
            </h1>
            {status && (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full bg-white border border-[#E2DDD2] text-[#656A61] shadow-2xs">
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    status === 'connected'
                      ? 'bg-[#7E8F6A] animate-pulse'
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
            <p className="text-sm text-[#787D74] mt-1.5 max-w-3xl leading-relaxed">
              {description}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
