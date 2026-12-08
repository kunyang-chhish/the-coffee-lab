import React from 'react';
import { motion } from 'framer-motion';
import { V60LogoIcon } from './V60LogoIcon';

interface SplashScreenProps {
  onDismiss: () => void;
}

const STEAM_PATHS = [
  {
    id: 'steam-left',
    d: 'M 20 26 C 17 20 22 14 19 6',
    delay: 0.28,
    finalOpacity: 0.32,
  },
  {
    id: 'steam-center',
    d: 'M 32 28 C 29 20 35 13 31 3',
    delay: 0.38,
    finalOpacity: 0.45,
  },
  {
    id: 'steam-right',
    d: 'M 44 26 C 41 19 46 14 43 7',
    delay: 0.48,
    finalOpacity: 0.32,
  },
];

export const SplashScreen: React.FC<SplashScreenProps> = ({ onDismiss }) => {
  return (
    <motion.div
      key="home-welcome-screen"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, y: -12 }}
      transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
      className="relative min-h-[100dvh] bg-[#09090B] text-zinc-100 flex flex-col justify-between overflow-hidden select-none"
    >
      {/* Subtle Ambient Warm Terracotta Halo */}
      <motion.div
        aria-hidden="true"
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 1.0, ease: [0.16, 1, 0.3, 1] }}
        className="pointer-events-none absolute top-[44%] left-1/2 -translate-x-1/2 -translate-y-1/2 w-[380px] h-[380px] sm:w-[500px] sm:h-[500px] rounded-full"
        style={{
          background:
            'radial-gradient(circle, rgba(200,109,68,0.16) 0%, rgba(200,109,68,0.045) 44%, rgba(9,9,11,0) 72%)',
        }}
      />

      {/* Centered Logo & Brand Lockup — Phase 1 (0.0s - 1.1s) */}
      <div className="relative z-10 flex-1 flex flex-col items-center justify-center px-6 pt-12 text-center">
        {/* Gentle One-Shot Rising Steam Lines (Settle Cleanly, No Infinite Loop) */}
        <svg
          viewBox="0 0 64 32"
          fill="none"
          aria-hidden="true"
          className="w-16 h-8 mb-2 overflow-visible"
        >
          {STEAM_PATHS.map((steam) => (
            <motion.path
              key={steam.id}
              d={steam.d}
              stroke="#C86D44"
              strokeWidth="1.65"
              strokeLinecap="round"
              initial={{ pathLength: 0, opacity: 0, y: 6 }}
              animate={{
                pathLength: 1,
                opacity: [0, 0.72, steam.finalOpacity],
                y: 0,
              }}
              transition={{
                duration: 0.82,
                delay: steam.delay,
                ease: [0.16, 1, 0.3, 1],
              }}
            />
          ))}
        </svg>

        {/* Frameless White V60 Server Emblem Directly on #09090B */}
        <motion.div
          initial={{ opacity: 0, scale: 0.88, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ type: 'spring', stiffness: 220, damping: 24 }}
          className="flex items-center justify-center"
        >
          <V60LogoIcon strokeWidth={2.5} className="w-24 h-24 text-white" />
        </motion.div>

        {/* Wordmark Only */}
        <motion.h1
          initial={{ opacity: 0, scale: 0.94, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ type: 'spring', stiffness: 220, damping: 24, delay: 0.12 }}
          className="mt-5 text-2xl sm:text-3xl font-semibold tracking-tight text-zinc-50"
        >
          The Coffee Lab
        </motion.h1>
      </div>

      {/* Bottom Terracotta CTA Area — Phase 2 (~1.0s onward) */}
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.95, type: 'spring', stiffness: 260, damping: 24 }}
        className="relative z-10 pb-[max(2.5rem,env(safe-area-inset-bottom))] px-6 max-w-md mx-auto w-full flex flex-col items-center"
      >
        <motion.button
          type="button"
          whileTap={{ scale: 0.97 }}
          onClick={onDismiss}
          className="w-full bg-[#C86D44] hover:bg-[#D47A52] text-zinc-950 font-semibold text-base py-4 px-6 rounded-2xl shadow-lg shadow-[#C86D44]/15 transition-colors cursor-pointer"
        >
          Let&apos;s brew!
        </motion.button>

        <p className="mt-4 text-[11px] font-mono text-zinc-600 tracking-wide">
          created by: zamar
        </p>
      </motion.div>
    </motion.div>
  );
};
