import React from 'react';
import { motion } from 'framer-motion';
import type { PaperType } from '../types/coffee';
import { V60LogoIcon } from './V60LogoIcon';
import { PWAInstallButton } from './PWAInstallButton';

interface HeaderProps {
  paperType: PaperType;
  onChangePaperType: (paper: PaperType) => void;
  onGoHome: () => void;
}

const PAPER_OPTIONS: Array<{ id: PaperType; label: string }> = [
  { id: 'untabbed', label: 'Untabbed' },
  { id: 'tabbed', label: 'Tabbed' },
];

export const Header: React.FC<HeaderProps> = ({
  paperType,
  onChangePaperType,
  onGoHome,
}) => {
  return (
    <header className="sticky top-0 z-30 bg-[#11100F]/88 backdrop-blur-xl border-b border-[rgba(255,245,235,0.07)]">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-2.5">
        <motion.button
          type="button"
          whileTap={{ scale: 0.97 }}
          onClick={onGoHome}
          title="Return to Home Screen"
          className="flex items-center gap-2.5 group min-w-0 cursor-pointer"
          aria-label="The Coffee Lab — Return to Home Screen"
        >
          <div className="w-8 h-8 rounded-lg bg-[#181615] border border-[rgba(255,245,235,0.1)] flex items-center justify-center shrink-0 group-hover:border-[#C86D44]/60 transition-colors">
            <V60LogoIcon className="w-4 h-4 text-[#F5F2EE]" />
          </div>
          <span className="text-sm sm:text-[15px] font-semibold tracking-tight text-[#F5F2EE] whitespace-nowrap truncate">
            The Coffee Lab
          </span>
        </motion.button>

        <div className="flex items-center gap-2 shrink-0">
          <PWAInstallButton />

          <div
            role="group"
            aria-label="V60 Filter Paper Type"
            className="inline-flex bg-[#181615] p-0.5 rounded-xl border border-[rgba(255,245,235,0.07)] text-[11px]"
          >
            {PAPER_OPTIONS.map((opt) => {
              const isActive = paperType === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onChangePaperType(opt.id)}
                  className={`relative px-2.5 py-1 rounded-lg font-medium whitespace-nowrap transition-colors ${
                    isActive
                      ? 'text-[#E59670] font-semibold'
                      : 'text-[#A8A29E] hover:text-[#F5F2EE]'
                  }`}
                >
                  {isActive && (
                    <motion.div
                      layoutId="header-paper-pill"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-lg bg-[#C86D44]/15 backdrop-blur-md border border-[#C86D44]/80 pointer-events-none"
                    />
                  )}
                  <span className="relative z-10">{opt.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </header>
  );
};
