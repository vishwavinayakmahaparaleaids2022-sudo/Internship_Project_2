'use client';

import { Menu } from 'lucide-react';

interface TopbarProps {
  onMenuClick: () => void;
}

export default function Topbar({ onMenuClick }: TopbarProps) {
  return (
    <header className="sticky top-0 z-20 h-14 bg-slate-950/80 backdrop-blur-md border-b border-slate-800/60 flex items-center px-4 md:px-6">
      <button
        onClick={onMenuClick}
        className="md:hidden p-2 text-slate-400 hover:text-slate-200 rounded-lg hover:bg-slate-800/60 transition-colors mr-3"
        aria-label="Toggle menu"
      >
        <Menu className="w-5 h-5" />
      </button>
      <div className="flex-1" />
      <span className="text-xs text-slate-500 hidden sm:block">
        Decathlon Sports India — Analytics Platform
      </span>
    </header>
  );
}
