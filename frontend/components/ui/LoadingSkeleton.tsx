export default function LoadingSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div className="animate-pulse space-y-3">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="h-4 bg-[#EAE6DC] rounded w-full" />
      ))}
    </div>
  );
}

export function KPICardSkeleton() {
  return (
    <div className="bg-white border border-[#E2DDD2] rounded-xl p-5 animate-pulse">
      <div className="h-3 bg-[#EAE6DC] rounded w-20 mb-3" />
      <div className="h-7 bg-[#E0DBCF] rounded w-28 mb-2" />
      <div className="h-3 bg-[#EAE6DC] rounded w-16" />
    </div>
  );
}

export function ChartSkeleton() {
  return (
    <div className="bg-white border border-[#E2DDD2] rounded-xl p-5 animate-pulse">
      <div className="h-4 bg-[#EAE6DC] rounded w-32 mb-6" />
      <div className="h-56 bg-[#F2EFE9] rounded" />
    </div>
  );
}
