import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Compass, NotebookPen, SlidersHorizontal, Timer } from 'lucide-react';
import type { AppStep } from '../types/coffee';

interface BottomNavDockProps {
  step: AppStep;
  isOriginComplete: boolean;
  isRecipeSelected: boolean;
  hidden: boolean;
  onSelectStep: (targetStep: AppStep) => void;
}

export const BottomNavDock: React.FC<BottomNavDockProps> = ({
  step,
  isOriginComplete,
  isRecipeSelected,
  hidden,
  onSelectStep,
}) => {
  const tabs: Array<{
    id: AppStep;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    disabled: boolean;
  }> = [
    { id: 1, label: 'Origin', icon: Compass, disabled: false },
    { id: 2, label: 'Calibrate', icon: SlidersHorizontal, disabled: !isOriginComplete },
    { id: 3, label: 'Brew', icon: Timer, disabled: !isOriginComplete || !isRecipeSelected },
    { id: 4, label: 'Log', icon: NotebookPen, disabled: false },
  ];

  return (
    <AnimatePresence>
      {!hidden && (
        <motion.nav
          key="bottom-nav-dock"
          aria-label="Primary Navigation"
          initial={{ y: 80, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 80, opacity: 0 }}
          transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
          className="fixed bottom-4 inset-x-4 z-40 pointer-events-none flex justify-center"
        >
          <div className="pointer-events-auto w-full max-w-md bg-[#111216]/85 backdrop-blur-2xl border border-white/[0.1] rounded-2xl p-1.5 grid grid-cols-4 gap-1 shadow-[0_18px_42px_rgba(0,0,0,0.8),inset_0_1px_0_rgba(255,255,255,0.09)]">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = step === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  disabled={tab.disabled}
                  onClick={() => onSelectStep(tab.id)}
                  className={`relative flex flex-col items-center justify-center gap-1 py-2 px-2 rounded-xl text-[11px] font-medium transition-all active:scale-[0.97] min-h-[48px] border ${
                    isActive
                      ? 'bg-[#E86F3A]/15 backdrop-blur-md border-[#E86F3A]/80 shadow-[0_0_20px_rgba(232,111,58,0.22)] text-[#FF9466] font-semibold'
                      : tab.disabled
                      ? 'border-transparent text-zinc-600 opacity-40 cursor-not-allowed'
                      : 'border-transparent text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.04]'
                  }`}
                >
                  <Icon className="w-[18px] h-[18px]" />
                  <span className="leading-none tracking-tight">{tab.label}</span>
                </button>
              );
            })}
          </div>
        </motion.nav>
      )}
    </AnimatePresence>
  );
};
