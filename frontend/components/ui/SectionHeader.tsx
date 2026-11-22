interface SectionHeaderProps {
  title: string;
  description?: string;
  action?: React.ReactNode;
}

export default function SectionHeader({ title, description, action }: SectionHeaderProps) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-3.5 pb-2 border-b border-[#EAE6DC] gap-2">
      <div>
        <h2 className="text-sm sm:text-base font-semibold text-[#333831] tracking-tight">{title}</h2>
        {description && <p className="text-xs text-[#787D74] mt-0.5">{description}</p>}
      </div>
      {action && <div className="text-xs text-[#787D74] shrink-0 self-start sm:self-auto">{action}</div>}
    </div>
  );
}
