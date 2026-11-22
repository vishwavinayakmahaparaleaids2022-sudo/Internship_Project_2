'use client';

import { AlertCircle, RefreshCw } from 'lucide-react';

interface ErrorStateProps {
  message: string;
  onRetry?: () => void;
}

export default function ErrorState({ message, onRetry }: ErrorStateProps) {
  return (
    <div className="bg-[#FAF4F2] border border-[#F2C6BA] rounded-xl p-6 flex flex-col items-center justify-center text-center">
      <AlertCircle className="w-6 h-6 text-[#B85D43] mb-2" />
      <p className="text-xs text-[#A56447] mb-3">{message}</p>
      {onRetry && (
        <button
          onClick={onRetry}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#333831] bg-white hover:bg-[#F7F6F0] border border-[#E2DDD2] rounded-lg transition-colors shadow-2xs"
        >
          <RefreshCw className="w-3.5 h-3.5 text-[#7E8F6A]" />
          Retry
        </button>
      )}
    </div>
  );
}
