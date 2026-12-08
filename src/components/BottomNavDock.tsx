import React from 'react';
import { motion } from 'framer-motion';
import { Compass, NotebookPen, SlidersHorizontal, Timer } from 'lucide-react';
import type { AppStep } from '../types/coffee';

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
  return (
    <nav
      aria-label="Primary Navigation"
      className="fixed bottom-[max(1rem,env(safe-area-inset-bottom))] inset-x-4 z-40 pointer-events-none flex justify-center"
    >
      <div className="pointer-events-auto w-full max-w-md bg-[#181615]/95 backdrop-blur-2xl border border-[rgba(255,245,235,0.08)] rounded-2xl p-1.5 grid grid-cols-4 gap-1 shadow-[0_14px_34px_rgba(0,0,0,0.65)]">
        {NAV_TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = step === tab.id;
          return (
            <motion.button
              key={tab.id}
              type="button"
              aria-current={isActive ? 'page' : undefined}
              whileTap={{ scale: 0.96 }}
              onClick={() => onSelectStep(tab.id)}
              className={`relative flex flex-col items-center justify-center gap-1 py-2 px-2 rounded-xl text-[11px] font-medium transition-colors min-h-[48px] cursor-pointer ${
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
              <Icon className="relative z-10 w-[18px] h-[18px]" />
              <span className="relative z-10 leading-none tracking-tight">{tab.label}</span>
            </motion.button>
          );
        })}
      </div>
    </nav>
  );
};
