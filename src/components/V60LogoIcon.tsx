import React from 'react';

interface V60LogoIconProps {
  className?: string;
  strokeWidth?: number;
}

export const V60LogoIcon: React.FC<V60LogoIconProps> = ({
  className = 'w-6 h-6',
  strokeWidth = 3.2,
}) => (
  <svg
    viewBox="0 0 64 64"
    fill="none"
    stroke="currentColor"
    strokeWidth={strokeWidth}
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    className={className}
  >
    <path d="M 18 12 L 46 12 L 37 28 L 27 28 Z" />
    <path d="M 43 16 C 50 16 50 24 41 24" />
    <line x1="24" y1="28" x2="40" y2="28" />
    <path d="M 27 28 L 19 48 C 18 51 20 54 24 54 L 40 54 C 44 54 46 51 45 48 L 37 28" />
    <path d="M 41 34 C 49 34 50 45 44 47" />
    <path d="M 22 44 Q 27 42 32 44 T 42 44" strokeWidth={Math.max(1.8, Number((strokeWidth - 0.5).toFixed(2)))} />
  </svg>
);
