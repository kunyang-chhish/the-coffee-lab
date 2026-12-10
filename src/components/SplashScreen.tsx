import React from 'react';
import { motion } from 'framer-motion';
import { V60LogoIcon } from './V60LogoIcon';
import { triggerHaptic } from '../utils/audioAndWakeLock';

interface SplashScreenProps {
  onDismiss: () => void;
}

const STEAM_PATHS = [
  {
    id: 'steam-left',
    d: 'M 20 26 C 17 20 22 14 19 6',
    finalOpacity: 0.32,
  },
  {
    id: 'steam-center',
    d: 'M 32 28 C 29 20 35 13 31 3',
    finalOpacity: 0.45,
  },
  {
    id: 'steam-right',
    d: 'M 44 26 C 41 19 46 14 43 7',
    finalOpacity: 0.32,
  },
];

export const SplashScreen: React.FC<SplashScreenProps> = ({ onDismiss }) => {
  return (
    <motion.div
      key="home-welcome-screen"
      initial={false}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, y: -12 }}
      transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
      className="relative min-h-[100dvh] bg-[#09090B] text-zinc-100 flex flex-col justify-between overflow-hidden select-none"
    >
      {/* Subtle Ambient Warm Terracotta Halo */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-[36%] left-1/2 -translate-x-1/2 -translate-y-1/2 w-[380px] h-[380px] sm:w-[500px] sm:h-[500px] rounded-full"
        style={{
          background:
            'radial-gradient(circle, rgba(200,109,68,0.16) 0%, rgba(200,109,68,0.045) 44%, rgba(9,9,11,0) 72%)',
        }}
      />

      {/* Centered Logo & Brand Lockup — Positioned higher with generous separation from CTA */}
      <div className="relative z-10 flex-1 flex flex-col items-center justify-center px-6 pt-8 pb-20 sm:pb-28 phone-land:pt-4 phone-land:pb-12 text-center">
        {/* Crisp Rising Steam Lines (Immediately Visible on Frame 1) */}
        <svg
          viewBox="0 0 64 32"
          fill="none"
          aria-hidden="true"
          className="w-16 h-8 phone-land:w-12 phone-land:h-6 mb-2 phone-land:mb-1 overflow-visible"
        >
          {STEAM_PATHS.map((steam) => (
            <path
              key={steam.id}
              d={steam.d}
              stroke="#C86D44"
              strokeWidth="1.65"
              strokeLinecap="round"
              opacity={steam.finalOpacity}
            />
          ))}
        </svg>

        {/* Frameless White V60 Server Emblem Directly on #09090B */}
        <div className="flex items-center justify-center">
          <V60LogoIcon strokeWidth={2.5} className="w-24 h-24 phone-land:w-16 phone-land:h-16 text-white" />
        </div>

        {/* Wordmark Only */}
        <h1 className="mt-5 phone-land:mt-3 text-2xl sm:text-3xl font-semibold tracking-tight text-zinc-50">
          The Coffee Lab
        </h1>
      </div>

      {/* Bottom Terracotta CTA & Bottom-Anchored Credit (Immediately Visible on Mount) */}
      <div className="relative z-10 mt-6 phone-land:mt-4 px-6 max-w-md mx-auto w-full flex flex-col items-center">
        <motion.button
          type="button"
          whileTap={{ scale: 0.97 }}
          onClick={() => {
            triggerHaptic('toggle');
            onDismiss();
          }}
          className="w-full bg-[#C86D44] hover:bg-[#D47A52] text-zinc-950 font-semibold text-base py-4 phone-land:py-3.5 px-6 rounded-2xl shadow-lg shadow-[#C86D44]/15 transition-colors cursor-pointer"
        >
          Let&apos;s brew!
        </motion.button>

        <p className="mt-10 sm:mt-12 phone-land:mt-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] phone-land:pb-[max(0.75rem,env(safe-area-inset-bottom))] text-[11px] font-mono text-zinc-600 tracking-wide">
          created by: zamar
        </p>
      </div>
    </motion.div>
  );
};
