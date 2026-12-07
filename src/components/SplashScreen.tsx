import React, { useEffect } from 'react';
import { motion } from 'motion/react';
import { V60LogoIcon } from './V60LogoIcon';

interface SplashScreenProps {
  onDismiss: () => void;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({ onDismiss }) => {
  useEffect(() => {
    const timer = window.setTimeout(() => {
      onDismiss();
    }, 2000);
    return () => window.clearTimeout(timer);
  }, [onDismiss]);

  return (
    <div
      role="button"
      tabIndex={0}
      aria-label="Enter The Coffee Lab"
      onClick={onDismiss}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') onDismiss();
      }}
      className="relative min-h-[100dvh] bg-[#070709] text-zinc-100 flex flex-col items-center px-6 pt-12 pb-6 cursor-pointer select-none overflow-hidden focus-visible:outline-none"
    >
      {/* Subtle Ambient Radial Terracotta Aura */}
      <motion.div
        aria-hidden="true"
        initial={{ opacity: 0, scale: 0.85 }}
        animate={{ opacity: [0.35, 0.72, 0.58], scale: [0.92, 1.06, 1] }}
        transition={{ duration: 1.9, ease: [0.16, 1, 0.3, 1] }}
        className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[400px] h-[400px] sm:w-[520px] sm:h-[520px] rounded-full"
        style={{
          background:
            'radial-gradient(circle, rgba(232,111,58,0.24) 0%, rgba(232,111,58,0.08) 44%, rgba(7,7,9,0) 72%)',
        }}
      />

      <div className="relative z-10 flex-1 flex flex-col items-center justify-center text-center">
        {/* Scaled Borderless Floating V60 Emblem */}
        <motion.div
          initial={{ opacity: 0, scale: 0.9, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
          className="relative mb-6 flex items-center justify-center"
        >
          <V60LogoIcon
            strokeWidth={2.4}
            className="w-36 h-36 sm:w-44 sm:h-44 text-white drop-shadow-[0_0_24px_rgba(255,255,255,0.18)]"
          />
        </motion.div>

        {/* Staggered Fade-In Title */}
        <motion.h1
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.16, ease: [0.16, 1, 0.3, 1] }}
          className="text-2xl sm:text-3xl font-semibold tracking-tight text-zinc-50"
        >
          The Coffee Lab
        </motion.h1>

        {/* Sleek Calibration Progress Line */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.35, delay: 0.28 }}
          className="mt-6 w-36 h-[2px] rounded-full bg-white/[0.08] overflow-hidden"
        >
          <motion.div
            initial={{ scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{ duration: 1.72, delay: 0.25, ease: [0.22, 1, 0.36, 1] }}
            style={{ transformOrigin: 'left center' }}
            className="h-full w-full bg-gradient-to-r from-[#C25222] via-[#E86F3A] to-[#FF9466] shadow-[0_0_12px_rgba(255,148,102,0.85)]"
          />
        </motion.div>
      </div>

      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.5, delay: 0.35 }}
        className="relative z-10 mt-auto text-xs font-mono tracking-wider text-white"
      >
        created by: zamar
      </motion.p>
    </div>
  );
};
