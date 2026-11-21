import { Inbox } from 'lucide-react';

interface EmptyStateProps {
  message: string;
  icon?: React.ReactNode;
}

export default function EmptyState({ message, icon }: EmptyStateProps) {
  return (
    <div className="bg-slate-800/40 border border-slate-700/40 rounded-xl p-10 flex flex-col items-center justify-center text-center">
      {icon || <Inbox className="w-10 h-10 text-slate-600 mb-3" />}
      <p className="text-sm text-slate-500">{message}</p>
    </div>
  );
}
