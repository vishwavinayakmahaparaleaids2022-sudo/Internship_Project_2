interface StatusBadgeProps {
  variant: 'success' | 'warning' | 'danger' | 'info' | 'neutral';
  label: string;
}

const variantStyles: Record<StatusBadgeProps['variant'], string> = {
  success: 'bg-[#E8EDE4] text-[#526044] border-[#CAD8C5]',
  warning: 'bg-[#F7EFE9] text-[#A56447] border-[#EADBCB]',
  danger: 'bg-[#FDF0ED] text-[#B85D43] border-[#F2C6BA]',
  info: 'bg-[#EAF0F6] text-[#4A6B82] border-[#C8D8E4]',
  neutral: 'bg-[#F4EFEB] text-[#656A61] border-[#E2DDD2]',
};

export default function StatusBadge({ variant, label }: StatusBadgeProps) {
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium border ${variantStyles[variant]} transition-colors`}
    >
      {label}
    </span>
  );
}
