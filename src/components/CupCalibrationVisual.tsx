import React from 'react';
import { motion } from 'framer-motion';

interface CupCalibrationVisualProps {
  ratio: number; // 12.0 (concentrated) to 20.0 (delicate)
  estimatedTDS: number; // ~0.95 to ~1.85
  kettleTemp: number; // 82°C to 100°C
  beverageYield: number; // ml
}

/**
 * Minimalist borosilicate range server SVG for Screen 2 Cup Calibration.
 * - Liquid meniscus height and rich coffee opacity respond with damped spring physics.
 * - Three organic steam wisps drift continuously, scaling speed & visibility with kettle temperature.
 */
export const CupCalibrationVisual: React.FC<CupCalibrationVisualProps> = ({
  ratio,
  estimatedTDS,
  kettleTemp,
  beverageYield,
}) => {
  // Normalize concentration: 1:12 is dense/rich (1.0), 1:20 is light/tea-like (0.0)
  const ratioNorm = Math.max(0, Math.min(1, (20 - ratio) / 8));
  const tdsNorm = Math.max(0, Math.min(1, (estimatedTDS - 1.0) / 0.65));
  const richness = ratioNorm * 0.55 + tdsNorm * 0.45;

  // Map yield + ratio into a visually responsive liquid meniscus level inside the glass server (y: 36..62)
  // Higher ratio or larger yield raises volume cleanly while staying within the carafe belly
  const yieldNorm = Math.max(0, Math.min(1, (beverageYield - 120) / 360));
  const fillFraction = Math.max(0.24, Math.min(0.84, 0.34 + yieldNorm * 0.34 + (1 - ratioNorm) * 0.16));

  // Carafe interior vertical bounds inside SVG (viewBox 0 0 84 78): bottom y=68, neck y=30
  const liquidBottomY = 68;
  const maxLiquidHeight = 36;
  const liquidHeight = Number((fillFraction * maxLiquidHeight).toFixed(2));
  const meniscusY = Number((liquidBottomY - liquidHeight).toFixed(2));

  // Color depth shifts subtly from amber-copper (tea-like) to deep espresso-mahogany (concentrated)
  const topColor = richness > 0.6 ? '#B65A34' : richness > 0.35 ? '#C86D44' : '#D9855B';
  const bottomColor = richness > 0.6 ? '#2B130B' : richness > 0.35 ? '#3C1B10' : '#4E2617';

  // Temperature-scaled steam parameters (82°C -> gentle faint wisps, 100°C -> livelier wisps)
  const tempNorm = Math.max(0, Math.min(1, (kettleTemp - 82) / 18));
  const steamPeakOpacity = Number((0.18 + tempNorm * 0.42).toFixed(2));
  const baseDuration = Number((4.6 - tempNorm * 2.1).toFixed(2)); // 4.6s at 82°C -> 2.5s at 100°C

  const meniscusSpring = {
    type: 'spring' as const,
    stiffness: 220,
    damping: 28,
  };

  return (
    <div
      className="relative w-[76px] h-[70px] shrink-0 flex items-center justify-center select-none"
      aria-label={`Cup calibration carafe at 1:${ratio.toFixed(1)} ratio and ${kettleTemp}°C`}
    >
      <svg
        viewBox="0 0 84 78"
        className="w-full h-full overflow-visible"
        role="img"
        aria-hidden="true"
      >
        <defs>
          {/* Interior carafe clip path matching the borosilicate range server contour */}
          <clipPath id="cupServerInteriorClip">
            <path d="M 27 28 L 51 28 L 58 55 C 60 63 54 68 46 68 L 32 68 C 24 68 18 63 20 55 Z" />
          </clipPath>

          {/* Warm brewed coffee vertical gradient */}
          <linearGradient id="coffeeLiquidGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={topColor} stopOpacity={0.92} />
            <stop offset="38%" stopColor="#7C381E" stopOpacity={0.94} />
            <stop offset="100%" stopColor={bottomColor} stopOpacity={0.98} />
          </linearGradient>

          {/* Subtle glass highlight reflection */}
          <linearGradient id="glassReflectGrad" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#FFF5EB" stopOpacity="0.2" />
            <stop offset="100%" stopColor="#FFF5EB" stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* Rising Ambient Steam Wisps — speed & opacity respond to kettle temperature (82–100°C) */}
        <g fill="none" strokeLinecap="round">
          <motion.path
            d="M 32 22 C 29.5 16.5, 34.5 12, 31.5 6"
            stroke="#F5F2EE"
            strokeWidth="1.25"
            initial={{ y: 3, opacity: 0.05 }}
            animate={{
              y: [3, -4, 3],
              x: [-0.8, 1.1, -0.8],
              opacity: [steamPeakOpacity * 0.25, steamPeakOpacity, steamPeakOpacity * 0.25],
            }}
            transition={{
              duration: baseDuration,
              repeat: Infinity,
              ease: 'easeInOut',
            }}
          />
          <motion.path
            d="M 39 20 C 41.5 14, 36.5 9.5, 39.5 3.5"
            stroke="#E59670"
            strokeWidth="1.35"
            initial={{ y: 4, opacity: 0.08 }}
            animate={{
              y: [4, -5, 4],
              x: [0.9, -1.1, 0.9],
              opacity: [steamPeakOpacity * 0.3, Math.min(0.75, steamPeakOpacity * 1.15), steamPeakOpacity * 0.3],
            }}
            transition={{
              duration: Number((baseDuration * 0.88).toFixed(2)),
              delay: 0.45,
              repeat: Infinity,
              ease: 'easeInOut',
            }}
          />
          <motion.path
            d="M 46 22 C 43.5 17, 48.5 12.5, 45.8 7"
            stroke="#F5F2EE"
            strokeWidth="1.15"
            initial={{ y: 3, opacity: 0.05 }}
            animate={{
              y: [3, -3.5, 3],
              x: [-0.6, 0.9, -0.6],
              opacity: [steamPeakOpacity * 0.2, steamPeakOpacity * 0.85, steamPeakOpacity * 0.2],
            }}
            transition={{
              duration: Number((baseDuration * 1.12).toFixed(2)),
              delay: 0.9,
              repeat: Infinity,
              ease: 'easeInOut',
            }}
          />
        </g>

        {/* Animated Liquid Body & Meniscus Clipped Inside Glass Server */}
        <g clipPath="url(#cupServerInteriorClip)">
          <motion.rect
            x="16"
            width="46"
            initial={false}
            animate={{
              y: meniscusY,
              height: liquidHeight + 4,
            }}
            transition={meniscusSpring}
            fill="url(#coffeeLiquidGrad)"
          />

          {/* Luminous meniscus surface highlight ellipse */}
          <motion.ellipse
            cx="39"
            rx="21"
            ry="2.2"
            initial={false}
            animate={{ cy: meniscusY }}
            transition={meniscusSpring}
            fill="#F4B28E"
            fillOpacity={0.34 + richness * 0.14}
          />
        </g>

        {/* Borosilicate Glass Server Handle */}
        <path
          d="M 52.5 34 C 63 34, 65 44, 63 52 C 61.5 57.5, 57.5 60, 55.5 60"
          fill="none"
          stroke="rgba(245,242,238,0.28)"
          strokeWidth="1.8"
          strokeLinecap="round"
        />

        {/* Borosilicate Glass Server Outline & Pour Spout */}
        <path
          d="M 24.5 26.5 L 27 28 L 20 55 C 18 63 24 68 32 68 L 46 68 C 54 68 60 63 58 55 L 51 28 L 53.5 26.5"
          fill="none"
          stroke="rgba(245,242,238,0.38)"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Rim Collar */}
        <line
          x1="26"
          y1="28"
          x2="52"
          y2="28"
          stroke="rgba(245,242,238,0.24)"
          strokeWidth="1.2"
          strokeLinecap="round"
        />

        {/* Delicate Left Glass Specular Streak */}
        <path
          d="M 27.5 36 L 23.8 53"
          stroke="url(#glassReflectGrad)"
          strokeWidth="2.2"
          strokeLinecap="round"
        />

        {/* Volumetric Calibration Ticks on Carafe Face */}
        <g stroke="rgba(245,242,238,0.26)" strokeWidth="1" strokeLinecap="round">
          <line x1="45" y1="43" x2="49.5" y2="43" />
          <line x1="46.5" y1="50" x2="50.5" y2="50" />
          <line x1="45.5" y1="57" x2="50.5" y2="57" />
        </g>

        {/* Subtle Base Shadow Line */}
        <ellipse cx="39" cy="71.5" rx="18" ry="1.8" fill="rgba(0,0,0,0.45)" />
      </svg>
    </div>
  );
};
