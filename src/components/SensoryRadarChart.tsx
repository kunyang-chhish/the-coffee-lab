import React, { useCallback, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import type { SensoryProfile } from '../types/coffee';

interface SensoryRadarChartProps {
  sensory: SensoryProfile;
  flavorSteering: number;
  onChangeFlavorSteering: (val: number) => void;
}

const SVG_W = 320;
const SVG_H = 260;
const CX = 160;
const CY = 130;
const MAX_R = 92;

const GRID_SCALES = [0.25, 0.5, 0.75, 1.0];

const diamondPoints = (r: number) =>
  `${CX},${CY - r} ${CX + r},${CY} ${CX},${CY + r} ${CX - r},${CY}`;

const clampAxis = (value: number) => Math.max(6, Math.min(100, value));

export const SensoryRadarChart: React.FC<SensoryRadarChartProps> = ({
  sensory,
  flavorSteering,
  onChangeFlavorSteering,
}) => {
  const plotRef = useRef<HTMLDivElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [hoveredAxis, setHoveredAxis] = useState<'acidity' | 'sweetness' | 'body' | 'clarity' | null>(
    null,
  );

  const steerFromClientX = useCallback(
    (clientX: number) => {
      if (!plotRef.current) return;
      const rect = plotRef.current.getBoundingClientRect();
      // Map horizontal position across the diamond width to -100..+100 flavor steering
      const normX = (clientX - rect.left) / Math.max(1, rect.width);
      const centered = (normX - 0.5) / 0.36; // full range within the diamond span
      const raw = Math.max(-100, Math.min(100, centered * 100));
      const snapped = Math.round(raw / 5) * 5;
      onChangeFlavorSteering(snapped);
    },
    [onChangeFlavorSteering],
  );

  const acidR = (clampAxis(sensory.acidity) / 100) * MAX_R;
  const sweetR = (clampAxis(sensory.sweetness) / 100) * MAX_R;
  const bodyR = (clampAxis(sensory.body) / 100) * MAX_R;
  const clarityR = (clampAxis(sensory.clarity) / 100) * MAX_R;

  const topPt = { x: CX, y: Number((CY - acidR).toFixed(2)) };
  const rightPt = { x: Number((CX + sweetR).toFixed(2)), y: CY };
  const bottomPt = { x: CX, y: Number((CY + bodyR).toFixed(2)) };
  const leftPt = { x: Number((CX - clarityR).toFixed(2)), y: CY };

  const livePolygonPoints = `${topPt.x},${topPt.y} ${rightPt.x},${rightPt.y} ${bottomPt.x},${bottomPt.y} ${leftPt.x},${leftPt.y}`;

  const springTransition = {
    type: 'spring' as const,
    stiffness: 260,
    damping: 26,
    mass: 0.7,
  };

  const vertices: Array<{
    key: 'acidity' | 'sweetness' | 'body' | 'clarity';
    short: string;
    value: number;
    x: number;
    y: number;
  }> = [
    { key: 'acidity', short: 'ACID', value: sensory.acidity, x: topPt.x, y: topPt.y },
    { key: 'sweetness', short: 'SWT', value: sensory.sweetness, x: rightPt.x, y: rightPt.y },
    { key: 'body', short: 'BODY', value: sensory.body, x: bottomPt.x, y: bottomPt.y },
    { key: 'clarity', short: 'CLR', value: sensory.clarity, x: leftPt.x, y: leftPt.y },
  ];

  const flavorLabel =
    flavorSteering === 0
      ? 'Balanced'
      : flavorSteering < 0
      ? `${Math.abs(flavorSteering)}% Acidic`
      : `${flavorSteering}% Sweet/Body`;

  return (
    <div
      ref={plotRef}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        setIsDragging(true);
        steerFromClientX(e.clientX);
      }}
      onPointerMove={(e) => {
        if (isDragging) steerFromClientX(e.clientX);
      }}
      onPointerUp={(e) => {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) {
          e.currentTarget.releasePointerCapture(e.pointerId);
        }
        setIsDragging(false);
      }}
      onPointerCancel={() => setIsDragging(false)}
      className="relative bg-[#0A0B0E] border border-[#27272A] rounded-2xl p-2.5 sm:p-4 select-none touch-none overflow-hidden cursor-ew-resize"
    >
      {/* Subtle Dark Vignette */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 50%, rgba(10,11,14,0) 45%, rgba(7,7,9,0.55) 100%)',
        }}
      />

      {/* Compact Top Telemetry Line */}
      <div className="relative z-10 flex items-center justify-between gap-2 mb-1 px-1 text-[10px] font-mono">
        <span className="text-zinc-500 tracking-wider">4-AXIS SENSORY PROFILE</span>
        <span className="text-[#FF9466] font-semibold">
          {hoveredAxis
            ? `${vertices.find((v) => v.key === hoveredAxis)?.short} ${
                vertices.find((v) => v.key === hoveredAxis)?.value
              }/100`
            : flavorLabel}
        </span>
      </div>

      {/* 4-Axis Diamond Radar SVG */}
      <svg
        viewBox={`0 0 ${SVG_W} ${SVG_H}`}
        className="relative z-10 w-full max-w-[380px] mx-auto h-auto block"
        role="img"
        aria-label={`Sensory radar chart: Acidity ${sensory.acidity}, Sweetness ${sensory.sweetness}, Body ${sensory.body}, Clarity ${sensory.clarity}`}
      >
        <defs>
          <filter id="radarVertexGlow" x="-80%" y="-80%" width="260%" height="260%">
            <feGaussianBlur stdDeviation="3.5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <filter id="radarPolyGlow" x="-25%" y="-25%" width="150%" height="150%">
            <feGaussianBlur stdDeviation="2.5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Corner Calibration L-Reticles */}
        <g stroke="rgba(255,255,255,0.18)" strokeWidth="1" fill="none">
          <path d="M 10 18 L 10 10 L 18 10" />
          <path d="M 302 10 L 310 10 L 310 18" />
          <path d="M 10 242 L 10 250 L 18 250" />
          <path d="M 302 250 L 310 250 L 310 242" />
        </g>

        {/* 4 Concentric Rotated-Square Grid Rings (25%, 50%, 75%, 100%) */}
        {GRID_SCALES.map((scale) => (
          <polygon
            key={scale}
            points={diamondPoints(MAX_R * scale)}
            fill="none"
            stroke="#27272A"
            strokeWidth={scale === 1 ? 1.25 : 1}
          />
        ))}

        {/* Crosshair Axes */}
        <line x1={CX} y1={CY - MAX_R} x2={CX} y2={CY + MAX_R} stroke="#27272A" strokeWidth="1" />
        <line x1={CX - MAX_R} y1={CY} x2={CX + MAX_R} y2={CY} stroke="#27272A" strokeWidth="1" />

        {/* Subtle Scale Ring Ticks (25 / 50 / 75 / 100) */}
        {GRID_SCALES.map((scale) => {
          const offset = MAX_R * scale * 0.5;
          return (
            <text
              key={`pct-${scale}`}
              x={CX + offset + 3}
              y={CY - offset - 2}
              fill="#52525B"
              fontSize="7.5"
              fontFamily="JetBrains Mono, monospace"
            >
              {Math.round(scale * 100)}
            </text>
          );
        })}

        {/* Live Sensory Polygon — Hollow Interior with Accent Outline */}
        <motion.polygon
          initial={false}
          animate={{ points: livePolygonPoints }}
          transition={springTransition}
          fill="none"
          stroke="#E86F3A"
          strokeWidth={2.5}
          strokeLinejoin="round"
          filter="url(#radarPolyGlow)"
        />

        {/* Glowing Terracotta Vertex Nodes */}
        {vertices.map((v) => {
          const isHot = hoveredAxis === v.key;
          return (
            <g
              key={v.key}
              onPointerEnter={() => setHoveredAxis(v.key)}
              onPointerLeave={() => setHoveredAxis(null)}
            >
              {/* Soft outer ambient halo */}
              <motion.circle
                initial={false}
                animate={{ cx: v.x, cy: v.y, r: isHot ? 12 : 9.5 }}
                transition={springTransition}
                fill="#E86F3A"
                fillOpacity={isHot ? 0.34 : 0.22}
              />
              {/* Crisp glowing terracotta vertex node */}
              <motion.circle
                initial={false}
                animate={{ cx: v.x, cy: v.y, r: isHot ? 6.5 : 5.5 }}
                transition={springTransition}
                fill="#FF9466"
                filter="url(#radarVertexGlow)"
              />
            </g>
          );
        })}

        {/* Uppercase Monospace Vertex Labels Outside the 4 Points */}
        <text
          x={CX}
          y={22}
          textAnchor="middle"
          fill={hoveredAxis === 'acidity' ? '#FF9466' : '#D4D4D8'}
          fontSize="11"
          fontWeight="600"
          letterSpacing="0.12em"
          fontFamily="JetBrains Mono, monospace"
        >
          ACID
        </text>
        <text
          x={CX + MAX_R + 14}
          y={CY + 4}
          textAnchor="start"
          fill={hoveredAxis === 'sweetness' ? '#FF9466' : '#D4D4D8'}
          fontSize="11"
          fontWeight="600"
          letterSpacing="0.12em"
          fontFamily="JetBrains Mono, monospace"
        >
          SWT
        </text>
        <text
          x={CX}
          y={CY + MAX_R + 22}
          textAnchor="middle"
          fill={hoveredAxis === 'body' ? '#FF9466' : '#D4D4D8'}
          fontSize="11"
          fontWeight="600"
          letterSpacing="0.12em"
          fontFamily="JetBrains Mono, monospace"
        >
          BODY
        </text>
        <text
          x={CX - MAX_R - 14}
          y={CY + 4}
          textAnchor="end"
          fill={hoveredAxis === 'clarity' ? '#FF9466' : '#D4D4D8'}
          fontSize="11"
          fontWeight="600"
          letterSpacing="0.12em"
          fontFamily="JetBrains Mono, monospace"
        >
          CLR
        </text>
      </svg>
    </div>
  );
};
