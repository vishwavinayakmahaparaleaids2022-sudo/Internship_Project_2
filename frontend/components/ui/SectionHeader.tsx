interface SectionHeaderProps {
  title: string;
  description?: string;
  action?: React.ReactNode;
}

export default function SectionHeader({ title, description, action }: SectionHeaderProps) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1 mb-4">
      <div>
        <h2 className="text-[15px] font-semibold text-[#333831] tracking-tight">{title}</h2>
        {description && (
          <p className="text-xs text-[#787D74] mt-0.5 leading-relaxed">{description}</p>
        )}
      </div>
      {action && <div className="text-xs text-[#787D74] shrink-0">{action}</div>}
    </div>
  );
}
