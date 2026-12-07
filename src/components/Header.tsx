import React from 'react';
import type { PaperType } from '../types/coffee';
import { V60LogoIcon } from './V60LogoIcon';
import { PWAInstallButton } from './PWAInstallButton';

interface HeaderProps {
  paperType: PaperType;
  onChangePaperType: (paper: PaperType) => void;
  onGoHome: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  paperType,
  onChangePaperType,
  onGoHome,
}) => {
  return (
    <header className="sticky top-0 z-30 bg-[#070709]/80 backdrop-blur-xl border-b border-white/[0.07]">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-2.5">
        <button
          type="button"
          onClick={onGoHome}
          title="Reset session and return to Origin"
          className="flex items-center gap-2.5 group active:scale-[0.98] transition-transform min-w-0 cursor-pointer"
          aria-label="The Coffee Lab — Reset session and return to first screen"
        >
          <div className="w-8 h-8 rounded-lg bg-[#09090B] border border-white/[0.12] shadow-[inset_0_1px_0_rgba(255,255,255,0.1)] flex items-center justify-center shrink-0 group-hover:border-[#E86F3A]/55 transition-colors">
            <V60LogoIcon className="w-4 h-4 text-white" />
          </div>
          <span className="text-sm sm:text-[15px] font-semibold tracking-tight text-zinc-50 whitespace-nowrap truncate">
            The Coffee Lab
          </span>
        </button>

        <div className="flex items-center gap-2 shrink-0">
          <PWAInstallButton />

          <div
            role="group"
            aria-label="V60 Filter Paper Type"
            className="inline-flex bg-[#111216] p-0.5 rounded-xl border border-white/[0.09] shadow-[inset_0_1px_3px_rgba(0,0,0,0.55)] text-[11px]"
          >
            <button
              type="button"
              onClick={() => onChangePaperType('untabbed')}
              className={`px-2.5 py-1 rounded-lg font-medium whitespace-nowrap transition-all active:scale-[0.97] border ${
                paperType === 'untabbed'
                  ? 'bg-[#E86F3A]/15 backdrop-blur-md border-[#E86F3A]/80 shadow-[0_0_20px_rgba(232,111,58,0.22)] text-[#FF9466] font-semibold'
                  : 'border-transparent text-zinc-400 hover:text-zinc-100'
              }`}
            >
              Untabbed
            </button>
            <button
              type="button"
              onClick={() => onChangePaperType('tabbed')}
              className={`px-2.5 py-1 rounded-lg font-medium whitespace-nowrap transition-all active:scale-[0.97] border ${
                paperType === 'tabbed'
                  ? 'bg-[#E86F3A]/15 backdrop-blur-md border-[#E86F3A]/80 shadow-[0_0_20px_rgba(232,111,58,0.22)] text-[#FF9466] font-semibold'
                  : 'border-transparent text-zinc-400 hover:text-zinc-100'
              }`}
            >
              Tabbed
            </button>
          </div>
        </div>
      </div>
    </header>
  );
};
