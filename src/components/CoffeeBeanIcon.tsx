import React from 'react';

interface BeanPalette {
  highlight: string;
  mid: string;
  edge: string;
  crease: string;
  cleftShadow: string;
  rimStroke: string;
  sheenOpacity: number;
  sheenSecondaryOpacity: number;
}

const ROAST_BEAN_PALETTES: Record<string, BeanPalette> = {
  light: {
    highlight: '#D69445',
    mid: '#BF7E34',
    edge: '#A86824',
    crease: '#EBC082',
    cleftShadow: '#6E3F0F',
    rimStroke: 'rgba(235, 192, 130, 0.28)',
    sheenOpacity: 0,
    sheenSecondaryOpacity: 0,
  },
  light_medium: {
    highlight: '#B36829',
    mid: '#97541E',
    edge: '#7D4214',
    crease: '#CE894B',
    cleftShadow: '#4B2407',
    rimStroke: 'rgba(206, 137, 75, 0.24)',
    sheenOpacity: 0,
    sheenSecondaryOpacity: 0,
  },
  medium: {
    highlight: '#87471C',
    mid: '#6D3614',
    edge: '#54280D',
    crease: '#A66335',
    cleftShadow: '#2E1305',
    rimStroke: 'rgba(166, 99, 53, 0.24)',
    sheenOpacity: 0.055,
    sheenSecondaryOpacity: 0,
  },
  medium_dark: {
    highlight: '#5E2E14',
    mid: '#49220E',
    edge: '#361708',
    crease: '#784122',
    cleftShadow: '#1B0903',
    rimStroke: 'rgba(255, 210, 180, 0.16)',
    sheenOpacity: 0.11,
    sheenSecondaryOpacity: 0.06,
  },
  dark: {
    highlight: '#3D1D0E',
    mid: '#2C1409',
    edge: '#1C0B04',
    crease: '#522B18',
    cleftShadow: '#0C0401',
    rimStroke: 'rgba(255, 255, 255, 0.18)',
    sheenOpacity: 0.18,
    sheenSecondaryOpacity: 0.1,
  },
};

interface CoffeeBeanIconProps {
  roastId: string;
  className?: string;
}

export const CoffeeBeanIcon: React.FC<CoffeeBeanIconProps> = ({
  roastId,
  className = 'w-7 h-7',
}) => {
  const palette = ROAST_BEAN_PALETTES[roastId] ?? ROAST_BEAN_PALETTES.medium;
  const gradId = `coffee-bean-grad-${roastId}`;
  const clipId = `coffee-bean-clip-${roastId}`;
  const sheenId = `coffee-bean-sheen-${roastId}`;

  return (
    <svg
      viewBox="0 0 40 40"
      className={`${className} shrink-0 overflow-visible`}
      aria-hidden="true"
    >
      <defs>
        {/* 3D Spherical Radial Shading */}
        <radialGradient id={gradId} cx="35%" cy="28%" r="72%" fx="32%" fy="26%">
          <stop offset="0%" stopColor={palette.highlight} />
          <stop offset="56%" stopColor={palette.mid} />
          <stop offset="100%" stopColor={palette.edge} />
        </radialGradient>

        {/* Clip to Bean Oval Silhouette */}
        <clipPath id={clipId}>
          <ellipse cx="20" cy="20" rx="11.2" ry="15.2" />
        </clipPath>

        {/* Specular Surface Oil Sheen Gradient */}
        <linearGradient id={sheenId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="1" />
          <stop offset="60%" stopColor="#FFFFFF" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* Subtle Grounding Drop Shadow */}
      <ellipse
        cx="21"
        cy="22"
        rx="11"
        ry="14.6"
        transform="rotate(-22 20 20)"
        fill="rgba(0, 0, 0, 0.45)"
      />

      {/* Tilted Coffee Bean (-22deg) */}
      <g transform="rotate(-22 20 20)">
        {/* Main 3D Shaded Oval Bean Body */}
        <ellipse
          cx="20"
          cy="20"
          rx="11.2"
          ry="15.2"
          fill={`url(#${gradId})`}
          stroke={palette.rimStroke}
          strokeWidth="0.9"
        />

        {/* Interior Clipped Details: S-Shaped Center Crease & Progressive Oil Sheen */}
        <g clipPath={`url(#${clipId})`}>
          {/* Soft lower-right ambient occlusion for 3D volume */}
          <ellipse
            cx="24.5"
            cy="25"
            rx="10"
            ry="13"
            fill="rgba(0, 0, 0, 0.24)"
          />

          {/* Carved S-Shaped Center Crease Shadow Cleft */}
          <path
            d="M 19.6 5.4 C 15.8 13.2, 23.2 26.8, 19.6 34.6"
            fill="none"
            stroke={palette.cleftShadow}
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeOpacity="0.88"
          />

          {/* Chaff / Center Cut Highlight Edge */}
          <path
            d="M 20.5 6.0 C 16.9 13.5, 24.1 26.5, 20.4 34.0"
            fill="none"
            stroke={palette.crease}
            strokeWidth="1.25"
            strokeLinecap="round"
          />

          {/* Progressive Surface Oil Sheen (Satin -> Subtle Gloss -> Specular Oil) */}
          {palette.sheenOpacity > 0 && (
            <ellipse
              cx="14.6"
              cy="13.8"
              rx="3.4"
              ry="7.6"
              transform="rotate(8 14.6 13.8)"
              fill={`url(#${sheenId})`}
              opacity={palette.sheenOpacity}
            />
          )}

          {palette.sheenSecondaryOpacity > 0 && (
            <ellipse
              cx="25.2"
              cy="17.5"
              rx="1.9"
              ry="4.8"
              transform="rotate(-10 25.2 17.5)"
              fill="#FFFFFF"
              opacity={palette.sheenSecondaryOpacity}
            />
          )}
        </g>
      </g>
    </svg>
  );
};
