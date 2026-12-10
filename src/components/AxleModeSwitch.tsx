import React from 'react';
import type { AxleMode } from '../types/coffee';

interface AxleModeSwitchProps {
  axleMode: AxleMode;
  onChange: (mode: AxleMode) => void;
}

/**
 * Custom SVG tri-lobe (3-wing) Comandante C40 adjuster dial icon.
 * - Standard: matte-black (#1E1E24) with subtle metallic silver highlight & brass axle dot
 * - Red Clix: anodized Masai crimson-red (#E12D39) with bright metallic specular edge & steel axle dot
 */
const ComandanteDialIcon: React.FC<{ variant: AxleMode; active: boolean }> = ({
  variant,
  active,
}) => {
  const isRed = variant === 'redclix';
  const gradId = isRed ? 'c40-redclix-rim' : 'c40-standard-rim';

  // Symmetrical 3-wing tri-lobe Comandante adjuster dial silhouette centered at (12, 12)
  const triLobePath =
    'M12 2.4 C14.5 2.4 15.8 4.4 15.6 6.8 C15.5 7.9 16.0 8.8 17.0 9.4 C19.2 10.6 20.6 12.6 19.4 14.9 C18.2 17.1 15.8 17.3 13.7 16.2 C12.7 15.7 11.3 15.7 10.3 16.2 C8.2 17.3 5.8 17.1 4.6 14.9 C3.4 12.6 4.8 10.6 7.0 9.4 C8.0 8.8 8.5 7.9 8.4 6.8 C8.2 4.4 9.5 2.4 12 2.4 Z';

  return (
    <svg
      viewBox="0 0 24 24"
      className={`w-[18px] h-[18px] shrink-0 transition-opacity duration-200 ${
        active ? 'opacity-100' : 'opacity-65'
      }`}
      aria-hidden="true"
    >
      <defs>
        {isRed ? (
          <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FF8A93" />
            <stop offset="48%" stopColor="#E12D39" />
            <stop offset="100%" stopColor="#991B24" />
          </linearGradient>
        ) : (
          <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#E4E4E7" />
            <stop offset="50%" stopColor="#71717A" />
            <stop offset="100%" stopColor="#3F3F46" />
          </linearGradient>
        )}
      </defs>

      {/* Main 3-wing tri-lobe body */}
      <path
        d={triLobePath}
        fill={isRed ? '#E12D39' : '#1E1E24'}
        stroke={`url(#${gradId})`}
        strokeWidth="1.35"
        strokeLinejoin="round"
      />

      {/* Specular metallic rim accent on upper lobe */}
      <path
        d="M9.9 4.5 C10.6 3.5 13.4 3.5 14.1 4.5"
        fill="none"
        stroke={isRed ? 'rgba(255,215,219,0.75)' : 'rgba(244,244,245,0.65)'}
        strokeWidth="0.95"
        strokeLinecap="round"
      />

      {/* Subtle central machined collar */}
      <circle
        cx="12"
        cy="11.6"
        r="3.2"
        fill={isRed ? 'rgba(120,16,24,0.38)' : 'rgba(9,9,11,0.6)'}
        stroke={isRed ? 'rgba(255,160,168,0.45)' : 'rgba(212,212,216,0.5)'}
        strokeWidth="0.75"
      />

      {/* Center axle dot: brass for Standard, steel for Red Clix */}
      <circle
        cx="12"
        cy="11.6"
        r="1.55"
        fill={isRed ? '#E4E4E7' : '#D4A359'}
      />
      <circle
        cx="12"
        cy="11.6"
        r="0.55"
        fill={isRed ? '#52525B' : '#785520'}
      />
    </svg>
  );
};

export const AxleModeSwitch: React.FC<AxleModeSwitchProps> = ({ axleMode, onChange }) => {
  const isRedClix = axleMode === 'redclix';

  const handleSelect = (next: AxleMode) => {
    if (next === axleMode) return;
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      try {
        navigator.vibrate(10);
      } catch {
        // Ignore browsers blocking haptics
      }
    }
    onChange(next);
  };

  return (
    <div
      role="radiogroup"
      aria-label="Comandante C40 Axle Mode"
      className="relative inline-grid grid-cols-2 items-center p-0.5 rounded-full bg-[#141417] border border-[#26262C] shadow-[inset_0_1px_2px_rgba(0,0,0,0.5)] select-none shrink-0"
    >
      {/* Sliding Active Thumb (Unified Terracotta Accent) */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-0.5 bottom-0.5 left-0.5 w-[calc(50%-2px)] rounded-full bg-[#E86F3A]/15 backdrop-blur-md border border-[#D96B27]/90 shadow-[0_0_18px_rgba(217,107,39,0.28)]"
        style={{
          transform: isRedClix ? 'translateX(100%)' : 'translateX(0%)',
          transition: 'transform 200ms cubic-bezier(0.2, 0, 0, 1)',
        }}
      />

      {/* Standard (30 µm/click) */}
      <button
        type="button"
        role="radio"
        aria-checked={!isRedClix}
        aria-label="Standard Axle (30 µm per click)"
        title="Standard (30 µm/click)"
        onClick={() => handleSelect('standard')}
        className="relative z-10 inline-flex items-center justify-center px-2.5 py-1.5 rounded-full transition-colors cursor-pointer"
      >
        <ComandanteDialIcon variant="standard" active={!isRedClix} />
      </button>

      {/* Red Clix (15 µm/click) */}
      <button
        type="button"
        role="radio"
        aria-checked={isRedClix}
        aria-label="Red Clix Axle (15 µm per click)"
        title="Red Clix (15 µm/click)"
        onClick={() => handleSelect('redclix')}
        className="relative z-10 inline-flex items-center justify-center px-2.5 py-1.5 rounded-full transition-colors cursor-pointer"
      >
        <ComandanteDialIcon variant="redclix" active={isRedClix} />
      </button>
    </div>
  );
};
