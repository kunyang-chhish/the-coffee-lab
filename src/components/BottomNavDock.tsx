import React from 'react';
import { createPortal } from 'react-dom';
import { motion } from 'framer-motion';
import { Compass, NotebookPen, SlidersHorizontal, Timer } from 'lucide-react';
import type { AppStep } from '../types/coffee';
import { triggerHaptic } from '../utils/audioAndWakeLock';

interface BottomNavDockProps {
  step: AppStep;
  onSelectStep: (targetStep: AppStep) => void;
}

const NAV_TABS: Array<{
  id: AppStep;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 1, label: 'Origin', icon: Compass },
  { id: 2, label: 'Calibrate', icon: SlidersHorizontal },
  { id: 3, label: 'Brew', icon: Timer },
  { id: 4, label: 'Log', icon: NotebookPen },
];

export const BottomNavDock: React.FC<BottomNavDockProps> = ({ step, onSelectStep }) => {
  const dock = (
    <nav
      aria-label="Primary Navigation"
      className="pointer-events-none flex justify-center"
      style={{
        position: 'fixed',
        left: 'max(16px, env(safe-area-inset-left))',
        right: 'max(16px, env(safe-area-inset-right))',
        bottom: 'max(12px, env(safe-area-inset-bottom))',
        zIndex: 40,
      }}
    >
      <div className="pointer-events-auto w-full max-w-md phone-land:max-w-lg bg-[#181615]/95 backdrop-blur-2xl border border-[rgba(255,245,235,0.08)] rounded-2xl p-1.5 phone-land:p-1 grid grid-cols-4 gap-1 shadow-[0_14px_34px_rgba(0,0,0,0.65)]">
        {NAV_TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = step === tab.id;
          return (
            <motion.button
              key={tab.id}
              type="button"
              aria-current={isActive ? 'page' : undefined}
              whileTap={{ scale: 0.96 }}
              onClick={() => {
                if (tab.id !== step) {
                  triggerHaptic('toggle');
                }
                onSelectStep(tab.id);
              }}
              className={`relative flex flex-col phone-land:flex-row items-center justify-center gap-1 phone-land:gap-1.5 py-2 phone-land:py-1.5 px-2 rounded-xl text-[11px] font-medium transition-colors min-h-[48px] phone-land:min-h-[40px] cursor-pointer ${
                isActive
                  ? 'text-[#E59670] font-semibold'
                  : 'text-[#A8A29E] hover:text-[#F5F2EE] hover:bg-white/[0.04]'
              }`}
            >
              {isActive && (
                <motion.div
                  layoutId="nav-active-pill"
                  transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  className="absolute inset-0 rounded-xl bg-[#C86D44]/15 backdrop-blur-md border border-[#C86D44]/80 pointer-events-none"
                />
              )}
              <Icon className="relative z-10 w-[18px] h-[18px] phone-land:w-4 phone-land:h-4 shrink-0" />
              <span className="relative z-10 leading-none tracking-tight whitespace-nowrap">{tab.label}</span>
            </motion.button>
          );
        })}
      </div>
    </nav>
  );

  if (typeof document !== 'undefined') {
    return createPortal(dock, document.body);
  }
  return dock;
};
