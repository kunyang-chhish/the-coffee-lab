import React from 'react';
import { motion } from 'framer-motion';
import type { AxleMode, PaperType } from '../types/coffee';
import { AxleModeSwitch } from './AxleModeSwitch';
import { V60LogoIcon } from './V60LogoIcon';
import { PWAInstallButton } from './PWAInstallButton';

interface HeaderProps {
  paperType: PaperType;
  onChangePaperType: (paper: PaperType) => void;
  axleMode: AxleMode;
  onChangeAxleMode: (mode: AxleMode) => void;
  onGoHome: () => void;
}

/**
 * Minimalist line-art V60 paper filter cone SVG (1.5px stroke, rounded caps/joins).
 * - untabbed: flat, straight top rim + folded seam line down the right side
 * - tabbed: matching cone + signature small rounded/angled pull-tab extending above top-right rim
 */
const V60PaperFilterIcon: React.FC<{ variant: PaperType; active: boolean }> = ({
  variant,
  active,
}) => {
  const isTabbed = variant === 'tabbed';
  const strokeColor = active ? '#FF9466' : '#6E6E77';
  const accentColor = active ? '#D96B27' : '#6E6E77';

  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className="w-[18px] h-[18px] shrink-0 transition-colors duration-200"
      aria-hidden="true"
    >
      {isTabbed ? (
        <>
          {/* V60 cone body with top-right pull-tab */}
          <path
            d="M4 7 L15 7 L16.1 4.1 Q16.6 3 17.8 3 L19.1 3 Q20.3 3 20 4.3 L19.3 7 L12 20.2 Z"
            stroke={strokeColor}
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Subtle rim crease under the pull-tab */}
          <path
            d="M15 7 L19.3 7"
            stroke={accentColor}
            strokeWidth="1.5"
            strokeLinecap="round"
          />
          {/* Crisp folded paper seam running down the right side */}
          <path
            d="M16.7 7 L10.9 18.2"
            stroke={accentColor}
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </>
      ) : (
        <>
          {/* Original Japanese Untabbed V60 cone with completely flat top rim */}
          <path
            d="M4 7 L20 7 L12 20.2 Z"
            stroke={strokeColor}
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Crisp folded paper seam running down the right side */}
          <path
            d="M17.2 7 L11 18.2"
            stroke={accentColor}
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </>
      )}
    </svg>
  );
};

export const Header: React.FC<HeaderProps> = ({
  paperType,
  onChangePaperType,
  axleMode,
  onChangeAxleMode,
  onGoHome,
}) => {
  const isTabbed = paperType === 'tabbed';

  const handleSelectPaper = (next: PaperType) => {
    if (next === paperType) return;
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      try {
        navigator.vibrate(10);
      } catch {
        // Ignore unsupported haptics
      }
    }
    onChangePaperType(next);
  };

  return (
    <header className="sticky top-0 z-30 bg-[#11100F]/88 backdrop-blur-xl border-b border-[rgba(255,245,235,0.07)]">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 landscape-shell-container h-14 phone-land:h-12 flex items-center justify-between gap-2.5">
        {/* Frameless V60 icon + Wordmark (no squarish boundaries or button chrome) */}
        <motion.div
          role="button"
          tabIndex={0}
          whileTap={{ scale: 0.97 }}
          onClick={onGoHome}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onGoHome();
            }
          }}
          title="Return to Home Screen"
          className="flex items-center gap-2 min-w-0 cursor-pointer select-none focus:outline-none"
          aria-label="The Coffee Lab — Return to Home Screen"
        >
          <V60LogoIcon className="w-6 h-6 text-[#F5F2EE] shrink-0" />
          <span className="text-sm sm:text-[15px] font-semibold tracking-tight text-[#F5F2EE] whitespace-nowrap truncate">
            The Coffee Lab
          </span>
        </motion.div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <PWAInstallButton />

          {/* Comandante C40 Axle Mode Pill (Standard vs. Red Clix) */}
          <AxleModeSwitch axleMode={axleMode} onChange={onChangeAxleMode} />

          {/* Dark-Slate Hardware Segmented Pill for Tabbed vs. Untabbed V60 Paper (Icon-Only) */}
          <div
            role="radiogroup"
            aria-label="V60 Filter Paper Type"
            className="relative inline-grid grid-cols-2 items-center p-0.5 rounded-full bg-[#141417] border border-[#26262C] shadow-[inset_0_1px_2px_rgba(0,0,0,0.5)] select-none shrink-0"
          >
            {/* Smooth Sliding Active Thumb (Unified Terracotta Accent) */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute top-0.5 bottom-0.5 left-0.5 w-[calc(50%-2px)] rounded-full bg-[#E86F3A]/15 backdrop-blur-md border border-[#D96B27]/90 shadow-[0_0_18px_rgba(217,107,39,0.28)]"
              style={{
                transform: isTabbed ? 'translateX(0%)' : 'translateX(100%)',
                transition: 'transform 200ms cubic-bezier(0.2, 0, 0, 1)',
              }}
            />

            {/* Left Option: Tabbed (Newer Japan / EU V60 Paper — Default, +1 Click Coarser) */}
            <button
              type="button"
              role="radio"
              aria-checked={isTabbed}
              aria-label="Tabbed V60 Paper (+1 standard click / +2 Red Clix coarser)"
              title="Tabbed (Newer Japan / EU V60 Paper)"
              onClick={() => handleSelectPaper('tabbed')}
              className="relative z-10 inline-flex items-center justify-center px-2.5 py-1.5 rounded-full transition-colors cursor-pointer"
            >
              <V60PaperFilterIcon variant="tabbed" active={isTabbed} />
            </button>

            {/* Right Option: Untabbed (Original Japanese V60 Paper — Baseline Fast Flow) */}
            <button
              type="button"
              role="radio"
              aria-checked={!isTabbed}
              aria-label="Untabbed V60 Paper (Original Japanese, faster drawdown)"
              title="Untabbed (Original Japanese V60 Paper)"
              onClick={() => handleSelectPaper('untabbed')}
              className="relative z-10 inline-flex items-center justify-center px-2.5 py-1.5 rounded-full transition-colors cursor-pointer"
            >
              <V60PaperFilterIcon variant="untabbed" active={!isTabbed} />
            </button>
          </div>
        </div>
      </div>
    </header>
  );
};
