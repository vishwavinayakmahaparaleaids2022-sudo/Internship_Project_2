import React from 'react';
import { Inbox } from 'lucide-react';

interface EmptyStateProps {
  message?: string;
  title?: string;
  description?: string;
  icon?: React.ComponentType<{ className?: string }> | React.ReactNode;
}

export default function EmptyState({ message, title, description, icon }: EmptyStateProps) {
  const renderIcon = () => {
    if (!icon) {
      return <Inbox className="w-8 h-8 text-[#A5AA9F] mb-2.5" />;
    }
    if (React.isValidElement(icon)) {
      return icon;
    }
    const IconComp = icon as React.ComponentType<{ className?: string }>;
    return <IconComp className="w-8 h-8 text-[#A5AA9F] mb-2.5" />;
  };

  return (
    <div className="bg-[#FAF9F5] border border-dashed border-[#E2DDD2] rounded-xl p-8 sm:p-12 flex flex-col items-center justify-center text-center">
      {renderIcon()}
      {title && <h3 className="text-sm font-semibold text-[#333831] mb-1">{title}</h3>}
      <p className="text-xs text-[#787D74] max-w-sm leading-relaxed">
        {description || message || 'No data available'}
      </p>
    </div>
  );
}
