import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ChartSolveContext } from '../types/coffee';
import { RETENTION_FACTOR, solveParametersFromChart } from '../utils/extractionPhysics';

interface SCAControlChartProps {
  estimatedEY: number;
  estimatedTDS: number;
  zoneLabel: string;
  zoneColor: string;
  brewRatio: number;
  solveContext: ChartSolveContext;
  onSolveParameters: (solved: {
    ratio: number;
    temp: number;
    clicks: number;
    agitation: number;
  }) => void;
}

const SVG_W = 364;
const SVG_H = 244;

// Tight edge-to-edge optical telemetry geometry on a 364x244 viewport:
// X: 14%..26% EY (12% span) => 308px (42..350)
// Y: 1.00%..1.80% TDS (0.80% span) => 196px (16..212)
const X_MIN = 42;
const X_MAX = 350;
const PLOT_W = X_MAX - X_MIN; // 308

const Y_TOP = 16;
const Y_BOT = 212;
const PLOT_H = Y_BOT - Y_TOP; // 196

const EY_MIN = 14.0;
const EY_MAX = 26.0;
const TDS_MIN = 1.0;
const TDS_MAX = 1.8;

const eyToX = (ey: number) => X_MIN + ((ey - EY_MIN) / (EY_MAX - EY_MIN)) * PLOT_W;
const tdsToY = (tds: number) => Y_BOT - ((tds - TDS_MIN) / (TDS_MAX - TDS_MIN)) * PLOT_H;
const xToEy = (x: number) => EY_MIN + ((x - X_MIN) / PLOT_W) * (EY_MAX - EY_MIN);
const yToTds = (y: number) => TDS_MIN + ((Y_BOT - y) / PLOT_H) * (TDS_MAX - TDS_MIN);

// Fine micro-grid lines (every 1% EY, every 0.05% TDS)
const MICRO_X_VALUES = [15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25];
const MICRO_Y_VALUES = [
  1.05, 1.1, 1.15, 1.2, 1.25, 1.3, 1.35, 1.4, 1.45, 1.5, 1.55, 1.6, 1.65, 1.7, 1.75,
];

const PRIMARY_X_TICKS = [14, 18, 20, 22, 26];
const PRIMARY_Y_TICKS = [1.0, 1.15, 1.45, 1.8];

interface RatioIsoLine {
  ratio: number;
  label: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  labelX: number;
  labelY: number;
  labelAnchor: 'middle' | 'start' | 'end';
  tickX1: number;
  tickY1: number;
  tickX2: number;
  tickY2: number;
}

/**
 * Computes clipped constant-ratio iso-lines using authentic extraction physics:
 * TDS = EY / (Ratio - RETENTION_FACTOR)
 */
function buildRatioIsoLines(ratios: number[]): RatioIsoLine[] {
  return ratios.map((ratio) => {
    const eff = ratio - RETENTION_FACTOR; // 12, 14, 16

    const tdsAtEyMin = EY_MIN / eff;
    let startEy = EY_MIN;
    let startTds = tdsAtEyMin;
    if (tdsAtEyMin < TDS_MIN) {
      startTds = TDS_MIN;
      startEy = TDS_MIN * eff;
    }

    const eyAtTdsMax = TDS_MAX * eff;
    let endEy = eyAtTdsMax;
    let endTds = TDS_MAX;
    let exitsTop = true;
    if (eyAtTdsMax > EY_MAX) {
      exitsTop = false;
      endEy = EY_MAX;
      endTds = EY_MAX / eff;
    }

    const x1 = eyToX(startEy);
    const y1 = tdsToY(startTds);
    const x2 = eyToX(endEy);
    const y2 = tdsToY(endTds);

    return {
      ratio,
      label: `1:${ratio}`,
      x1,
      y1,
      x2,
      y2,
      labelX: exitsTop ? x2 : X_MAX - 5,
      labelY: exitsTop ? Y_TOP - 5 : y2 - 4,
      labelAnchor: exitsTop ? 'middle' : 'end',
      tickX1: exitsTop ? x2 : X_MAX,
      tickY1: exitsTop ? Y_TOP - 3 : y2,
      tickX2: exitsTop ? x2 : X_MAX + 3,
      tickY2: exitsTop ? Y_TOP : y2,
    };
  });
}

const RATIO_ISO_LINES = buildRatioIsoLines([14, 16, 18]);

export const SCAControlChart: React.FC<SCAControlChartProps> = ({
  estimatedEY,
  estimatedTDS,
  zoneLabel,
  zoneColor,
  brewRatio,
  solveContext,
  onSolveParameters,
}) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [draggingChart, setDraggingChart] = useState(false);

  // Refs for rAF-throttled parameter solving while preserving 1:1 120fps responsiveness
  const rafIdRef = useRef<number | null>(null);
  const pendingCoordsRef = useRef<{ x: number; y: number } | null>(null);
  const lastSolvedRef = useRef<{
    ratio: number;
    temp: number;
    clicks: number;
    agitation: number;
  } | null>(null);
  const solveContextRef = useRef<ChartSolveContext>(solveContext);
  solveContextRef.current = solveContext;

  // Prevent iOS/Android scroll & rubber-band bounce while actively dragging on the SVG
  useEffect(() => {
    const svgEl = svgRef.current;
    if (!svgEl) return;

    const handleTouchMove = (event: TouchEvent) => {
      if (draggingChart) {
        event.preventDefault();
      }
    };

    svgEl.addEventListener('touchmove', handleTouchMove, { passive: false });
    return () => {
      svgEl.removeEventListener('touchmove', handleTouchMove);
    };
  }, [draggingChart]);

  // Cancel any queued rAF on unmount
  useEffect(() => {
    return () => {
      if (rafIdRef.current !== null) {
        window.cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = null;
      }
    };
  }, []);

  const commitSolvedCoords = useCallback(
    (x: number, y: number) => {
      const targetEY = xToEy(x);
      const targetTDS = yToTds(y);
      const solved = solveParametersFromChart(targetEY, targetTDS, solveContextRef.current);
      const prev = lastSolvedRef.current;
      if (
        prev &&
        prev.ratio === solved.ratio &&
        prev.temp === solved.temp &&
        prev.clicks === solved.clicks &&
        prev.agitation === solved.agitation
      ) {
        return;
      }
      lastSolvedRef.current = solved;
      onSolveParameters(solved);
    },
    [onSolveParameters],
  );

  const scheduleSolve = useCallback(
    (x: number, y: number) => {
      pendingCoordsRef.current = { x, y };
      if (rafIdRef.current !== null) return;
      rafIdRef.current = window.requestAnimationFrame(() => {
        rafIdRef.current = null;
        const latest = pendingCoordsRef.current;
        if (latest) {
          commitSolvedCoords(latest.x, latest.y);
        }
      });
    },
    [commitSolvedCoords],
  );

  // Exact cursor/touch to SVG viewBox coordinate transform using native SVG matrix inverse
  const clientToPlotCoords = useCallback((clientX: number, clientY: number) => {
    const svgEl = svgRef.current;
    if (!svgEl) return null;

    const pt = svgEl.createSVGPoint();
    pt.x = clientX;
    pt.y = clientY;
    const ctm = svgEl.getScreenCTM();
    if (!ctm) return null;

    const svgPt = pt.matrixTransform(ctm.inverse());
    return {
      x: Math.max(X_MIN, Math.min(X_MAX, svgPt.x)),
      y: Math.max(Y_TOP, Math.min(Y_BOT, svgPt.y)),
    };
  }, []);

  const endDrag = useCallback(
    (pointerId?: number, target?: SVGSVGElement) => {
      if (target && pointerId !== undefined) {
        try {
          if (target.hasPointerCapture(pointerId)) {
            target.releasePointerCapture(pointerId);
          }
        } catch {
          // Ignore capture errors
        }
      }
      if (rafIdRef.current !== null) {
        window.cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = null;
      }
      if (pendingCoordsRef.current) {
        commitSolvedCoords(pendingCoordsRef.current.x, pendingCoordsRef.current.y);
        pendingCoordsRef.current = null;
      }
      lastSolvedRef.current = null;
      setDraggingChart(false);
    },
    [commitSolvedCoords],
  );

  // Single source of truth: puck, crosshairs, axis pills, and header all read directly from model EY & TDS
  const puckX = useMemo(
    () => Math.max(X_MIN, Math.min(X_MAX, eyToX(estimatedEY))),
    [estimatedEY],
  );
  const puckY = useMemo(
    () => Math.max(Y_TOP, Math.min(Y_BOT, tdsToY(estimatedTDS))),
    [estimatedTDS],
  );

  const displayEY = estimatedEY;
  const displayTDS = estimatedTDS;
  const displayRatio = brewRatio;
  const displayZoneLabel = zoneLabel;
  const displayZoneColor = zoneColor;

  // Clamp floating pills so they stay inside the SVG bounds with zero clipping
  const xPillCenter = Math.max(X_MIN + 21, Math.min(X_MAX - 21, puckX));
  const yPillCenter = Math.max(Y_TOP + 8, Math.min(Y_BOT - 8, puckY));

  const x18 = eyToX(18);
  const x22 = eyToX(22);
  const y145 = tdsToY(1.45);
  const y115 = tdsToY(1.15);
  const sweetW = x22 - x18;
  const sweetH = y115 - y145;

  const isSweetSpot =
    displayEY >= 18.0 && displayEY <= 22.0 && displayTDS >= 1.15 && displayTDS <= 1.45;

  return (
    <div
      style={{ touchAction: 'none', userSelect: 'none', WebkitUserSelect: 'none' }}
      className="scale-bezel border border-white/[0.08] rounded-2xl p-2.5 sm:p-4 select-none touch-none"
    >
      {/* Compact Non-Truncated Telemetry Header Directly Above Chart */}
      <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 text-[11px] sm:text-xs mb-2 px-0.5">
        <span className="text-zinc-400">Drag plot to solve Ratio, Temp, Grind &amp; Agitation</span>
        <div className="flex items-center gap-2 font-mono shrink-0">
          <span className="text-zinc-500">1:{displayRatio.toFixed(1)}</span>
          <span className="font-semibold tracking-tight" style={{ color: displayZoneColor }}>
            {displayZoneLabel}
          </span>
        </div>
      </div>

      {/* Edge-to-Edge Precision Optical Telemetry SVG Plot */}
      <svg
        ref={svgRef}
        viewBox={`0 0 ${SVG_W} ${SVG_H}`}
        role="application"
        aria-label={`SCA Brewing Control Chart. Current position ${displayEY.toFixed(1)}% extraction yield and ${displayTDS.toFixed(2)}% TDS in ${displayZoneLabel}. Drag to adjust brew parameters.`}
        style={{ touchAction: 'none', userSelect: 'none', WebkitUserSelect: 'none' }}
        onPointerDown={(e) => {
          e.preventDefault();
          const coords = clientToPlotCoords(e.clientX, e.clientY);
          if (!coords) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          setDraggingChart(true);
          pendingCoordsRef.current = coords;
          commitSolvedCoords(coords.x, coords.y);
        }}
        onPointerMove={(e) => {
          if (!draggingChart) return;
          e.preventDefault();
          const coords = clientToPlotCoords(e.clientX, e.clientY);
          if (!coords) return;
          scheduleSolve(coords.x, coords.y);
        }}
        onPointerUp={(e) => {
          if (draggingChart) {
            e.preventDefault();
            endDrag(e.pointerId, e.currentTarget);
          }
        }}
        onPointerCancel={(e) => {
          if (draggingChart) {
            endDrag(e.pointerId, e.currentTarget);
          }
        }}
        onLostPointerCapture={() => {
          if (draggingChart) {
            endDrag();
          }
        }}
        className={`w-full h-auto block select-none touch-none ${
          draggingChart ? 'cursor-grabbing' : 'cursor-crosshair'
        }`}
      >
        <defs>
          <clipPath id="scaOpticalPlotClip">
            <rect x={X_MIN} y={Y_TOP} width={PLOT_W} height={PLOT_H} />
          </clipPath>

          <radialGradient id="scaObsidianVignette" cx="50%" cy="50%" r="72%">
            <stop offset="45%" stopColor="#0A0B0E" stopOpacity="0" />
            <stop offset="100%" stopColor="#020203" stopOpacity="0.62" />
          </radialGradient>

          <radialGradient id="scaSweetSpotRadial" cx="50%" cy="50%" r="65%">
            <stop offset="0%" stopColor="#10B981" stopOpacity="0.18" />
            <stop offset="65%" stopColor="#10B981" stopOpacity="0.10" />
            <stop offset="100%" stopColor="#10B981" stopOpacity="0.04" />
          </radialGradient>

          <linearGradient id="scaStrongSweetGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#E86F3A" stopOpacity="0.13" />
            <stop offset="100%" stopColor="#E86F3A" stopOpacity="0.06" />
          </linearGradient>

          <linearGradient id="scaTeaCleanGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#A78BFA" stopOpacity="0.06" />
            <stop offset="100%" stopColor="#A78BFA" stopOpacity="0.11" />
          </linearGradient>

          <radialGradient id="scaBeaconGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={displayZoneColor} stopOpacity="0.42" />
            <stop offset="55%" stopColor={displayZoneColor} stopOpacity="0.16" />
            <stop offset="100%" stopColor={displayZoneColor} stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* 1. Deep Obsidian Glass Backdrop */}
        <rect x={X_MIN} y={Y_TOP} width={PLOT_W} height={PLOT_H} fill="#0A0B0E" />

        {/* Clipped Interior Telemetry Layers */}
        <g clipPath="url(#scaOpticalPlotClip)">
          {/* Strong / Sweet (18-22% EY, 1.45-1.80% TDS) */}
          <rect
            x={x18}
            y={Y_TOP}
            width={sweetW}
            height={y145 - Y_TOP}
            fill="url(#scaStrongSweetGrad)"
          />

          {/* Tea-Like / Clean (18-22% EY, 1.00-1.15% TDS) */}
          <rect
            x={x18}
            y={y115}
            width={sweetW}
            height={Y_BOT - y115}
            fill="url(#scaTeaCleanGrad)"
          />

          {/* Subtle Inner Vignette */}
          <rect
            x={X_MIN}
            y={Y_TOP}
            width={PLOT_W}
            height={PLOT_H}
            fill="url(#scaObsidianVignette)"
          />

          {/* 2. Fine Micro-Grid (every 1% EY and every 0.05% TDS) */}
          <g className="pointer-events-none">
            {MICRO_X_VALUES.map((ey) => {
              const x = eyToX(ey);
              if (ey === 18 || ey === 22) return null;
              return (
                <line
                  key={`mx-${ey}`}
                  x1={x}
                  y1={Y_TOP}
                  x2={x}
                  y2={Y_BOT}
                  stroke="rgba(255,255,255,0.035)"
                  strokeWidth="0.75"
                />
              );
            })}
            {MICRO_Y_VALUES.map((tds) => {
              const y = tdsToY(tds);
              if (Math.abs(tds - 1.15) < 0.001 || Math.abs(tds - 1.45) < 0.001) return null;
              return (
                <line
                  key={`my-${tds}`}
                  x1={X_MIN}
                  y1={y}
                  x2={X_MAX}
                  y2={y}
                  stroke="rgba(255,255,255,0.035)"
                  strokeWidth="0.75"
                />
              );
            })}
          </g>

          {/* 3. Diagonal Constant-Ratio Iso-Lines (1:14, 1:16, 1:18) */}
          <g className="pointer-events-none">
            {RATIO_ISO_LINES.map((iso) => {
              const isNearRatio = Math.abs(displayRatio - iso.ratio) <= 0.35;
              return (
                <line
                  key={`iso-${iso.ratio}`}
                  x1={iso.x1}
                  y1={iso.y1}
                  x2={iso.x2}
                  y2={iso.y2}
                  stroke={isNearRatio ? 'rgba(255,148,102,0.36)' : 'rgba(255,255,255,0.14)'}
                  strokeWidth={isNearRatio ? '1.1' : '0.85'}
                  strokeDasharray="3 3"
                />
              );
            })}
          </g>

          {/* 4. Primary 9-Zone Dashed Dividers */}
          <g className="pointer-events-none">
            <line
              x1={x18}
              y1={Y_TOP}
              x2={x18}
              y2={Y_BOT}
              stroke="rgba(255,255,255,0.13)"
              strokeWidth="1"
              strokeDasharray="3 3"
            />
            <line
              x1={x22}
              y1={Y_TOP}
              x2={x22}
              y2={Y_BOT}
              stroke="rgba(255,255,255,0.13)"
              strokeWidth="1"
              strokeDasharray="3 3"
            />
            <line
              x1={X_MIN}
              y1={y145}
              x2={X_MAX}
              y2={y145}
              stroke="rgba(255,255,255,0.13)"
              strokeWidth="1"
              strokeDasharray="3 3"
            />
            <line
              x1={X_MIN}
              y1={y115}
              x2={X_MAX}
              y2={y115}
              stroke="rgba(255,255,255,0.13)"
              strokeWidth="1"
              strokeDasharray="3 3"
            />
          </g>

          {/* 5. Illuminated SCA Ideal Sweet Spot */}
          <g className="pointer-events-none">
            <rect
              x={x18}
              y={y145}
              width={sweetW}
              height={sweetH}
              fill="url(#scaSweetSpotRadial)"
              stroke="#10B981"
              strokeWidth="1.5"
              strokeOpacity={isSweetSpot ? '0.95' : '0.8'}
            />

            {/* Precision Corner Target Brackets inside Sweet Spot */}
            <path
              d={`M ${x18 + 4} ${y145 + 10} L ${x18 + 4} ${y145 + 4} L ${x18 + 10} ${y145 + 4}`}
              fill="none"
              stroke="#34D399"
              strokeWidth="1.25"
              strokeOpacity="0.9"
            />
            <path
              d={`M ${x22 - 10} ${y145 + 4} L ${x22 - 4} ${y145 + 4} L ${x22 - 4} ${y145 + 10}`}
              fill="none"
              stroke="#34D399"
              strokeWidth="1.25"
              strokeOpacity="0.9"
            />
            <path
              d={`M ${x18 + 4} ${y115 - 10} L ${x18 + 4} ${y115 - 4} L ${x18 + 10} ${y115 - 4}`}
              fill="none"
              stroke="#34D399"
              strokeWidth="1.25"
              strokeOpacity="0.9"
            />
            <path
              d={`M ${x22 - 10} ${y115 - 4} L ${x22 - 4} ${y115 - 4} L ${x22 - 4} ${y115 - 10}`}
              fill="none"
              stroke="#34D399"
              strokeWidth="1.25"
              strokeOpacity="0.9"
            />
          </g>

          {/* 6. Crisp Larger Tracked-Out 9-Zone Typography (~25% larger & effortless on mobile) */}
          <g className="pointer-events-none" style={{ letterSpacing: '0.07em' }}>
            {/* Top Row: Strong (1.45% - 1.80% TDS) */}
            <text
              x={X_MIN + (x18 - X_MIN) / 2}
              y={Y_TOP + (y145 - Y_TOP) / 2 + 3}
              textAnchor="middle"
              fill="#71717A"
              fontSize="8.8"
              fontWeight="600"
            >
              STRONG / UNDER
            </text>
            <text
              x={x18 + sweetW / 2}
              y={Y_TOP + (y145 - Y_TOP) / 2 + 3}
              textAnchor="middle"
              fill="#FF9466"
              fillOpacity="0.95"
              fontSize="9.2"
              fontWeight="600"
            >
              STRONG / SWEET
            </text>
            <text
              x={x22 + (X_MAX - x22) / 2}
              y={Y_TOP + (y145 - Y_TOP) / 2 + 3}
              textAnchor="middle"
              fill="#71717A"
              fontSize="8.8"
              fontWeight="600"
            >
              STRONG / OVER
            </text>

            {/* Middle Row: Balanced (1.15% - 1.45% TDS) */}
            <text
              x={X_MIN + (x18 - X_MIN) / 2}
              y={y145 + sweetH / 2 + 3.5}
              textAnchor="middle"
              fill="#71717A"
              fontSize="9.2"
              fontWeight="600"
            >
              UNDER / SOUR
            </text>
            <text
              x={x18 + sweetW / 2}
              y={y145 + sweetH / 2 - 2}
              textAnchor="middle"
              fill="#34D399"
              fontSize="11"
              fontWeight="700"
            >
              SCA IDEAL
            </text>
            <text
              x={x18 + sweetW / 2}
              y={y145 + sweetH / 2 + 10.5}
              textAnchor="middle"
              fill="#34D399"
              fillOpacity="0.86"
              fontSize="8.8"
              fontWeight="600"
            >
              SWEET SPOT
            </text>
            <text
              x={x22 + (X_MAX - x22) / 2}
              y={y145 + sweetH / 2 + 3.5}
              textAnchor="middle"
              fill="#71717A"
              fontSize="9.2"
              fontWeight="600"
            >
              OVER / BITTER
            </text>

            {/* Bottom Row: Weak / Tea-Like (1.00% - 1.15% TDS) */}
            <text
              x={X_MIN + (x18 - X_MIN) / 2}
              y={y115 + (Y_BOT - y115) / 2 + 3.5}
              textAnchor="middle"
              fill="#71717A"
              fontSize="8.6"
              fontWeight="600"
            >
              WEAK / UNDER
            </text>
            <text
              x={x18 + sweetW / 2}
              y={y115 + (Y_BOT - y115) / 2 + 3.5}
              textAnchor="middle"
              fill="#A78BFA"
              fillOpacity="0.95"
              fontSize="8.6"
              fontWeight="600"
            >
              TEA-LIKE / CLEAN
            </text>
            <text
              x={x22 + (X_MAX - x22) / 2}
              y={y115 + (Y_BOT - y115) / 2 + 3.5}
              textAnchor="middle"
              fill="#71717A"
              fontSize="8.6"
              fontWeight="600"
            >
              WEAK / OVER
            </text>
          </g>

          {/* 7. Optical Reticle Crosshair Lines (Zero transition during active drag) */}
          <g className="pointer-events-none" style={{ transition: 'none' }}>
            <line
              x1={puckX}
              y1={Y_TOP}
              x2={puckX}
              y2={Y_BOT}
              stroke={displayZoneColor}
              strokeWidth="1.2"
              strokeDasharray="3 3"
              strokeOpacity="0.76"
            />
            <line
              x1={X_MIN}
              y1={puckY}
              x2={X_MAX}
              y2={puckY}
              stroke={displayZoneColor}
              strokeWidth="1.2"
              strokeDasharray="3 3"
              strokeOpacity="0.76"
            />
          </g>
        </g>

        {/* Crisp 1px Outer Frame (#27272A) */}
        <rect
          x={X_MIN}
          y={Y_TOP}
          width={PLOT_W}
          height={PLOT_H}
          fill="none"
          stroke="#27272A"
          strokeWidth="1"
          className="pointer-events-none"
        />

        {/* L-Shaped Corner Calibration Reticles at the Four Outer Corners */}
        <g
          className="pointer-events-none"
          fill="none"
          stroke="#71717A"
          strokeWidth="1.35"
          strokeLinecap="square"
        >
          <path d={`M ${X_MIN} ${Y_TOP + 7} L ${X_MIN} ${Y_TOP} L ${X_MIN + 7} ${Y_TOP}`} />
          <path d={`M ${X_MAX - 7} ${Y_TOP} L ${X_MAX} ${Y_TOP} L ${X_MAX} ${Y_TOP + 7}`} />
          <path d={`M ${X_MIN} ${Y_BOT - 7} L ${X_MIN} ${Y_BOT} L ${X_MIN + 7} ${Y_BOT}`} />
          <path d={`M ${X_MAX - 7} ${Y_BOT} L ${X_MAX} ${Y_BOT} L ${X_MAX} ${Y_BOT - 7}`} />
        </g>

        {/* Constant-Ratio Iso-Line Labels along Top / Right Edge */}
        <g className="pointer-events-none">
          {RATIO_ISO_LINES.map((iso) => {
            const isNearRatio = Math.abs(displayRatio - iso.ratio) <= 0.35;
            return (
              <g key={`iso-label-${iso.ratio}`}>
                <line
                  x1={iso.tickX1}
                  y1={iso.tickY1}
                  x2={iso.tickX2}
                  y2={iso.tickY2}
                  stroke={isNearRatio ? '#FF9466' : '#52525B'}
                  strokeWidth="1"
                />
                <text
                  x={iso.labelX}
                  y={iso.labelY}
                  textAnchor={iso.labelAnchor}
                  fill={isNearRatio ? '#FF9466' : '#8A8A96'}
                  fontSize="8.8"
                  fontWeight={isNearRatio ? '700' : '500'}
                  fontFamily="JetBrains Mono, monospace"
                >
                  {iso.label}
                </text>
              </g>
            );
          })}
        </g>

        {/* Static Axis Ticks & Larger Axis Tick Numbers */}
        <g className="pointer-events-none">
          {MICRO_X_VALUES.map((ey) => {
            const x = eyToX(ey);
            const isMajor = ey === 18 || ey === 20 || ey === 22;
            return (
              <line
                key={`xtick-${ey}`}
                x1={x}
                y1={Y_BOT}
                x2={x}
                y2={Y_BOT + (isMajor ? 4 : 2.5)}
                stroke={isMajor ? '#52525B' : '#2E2E34'}
                strokeWidth="1"
              />
            );
          })}
          {MICRO_Y_VALUES.map((tds) => {
            const y = tdsToY(tds);
            const isMajor = Math.abs(tds - 1.15) < 0.001 || Math.abs(tds - 1.45) < 0.001;
            return (
              <line
                key={`ytick-${tds}`}
                x1={X_MIN - (isMajor ? 4 : 2.5)}
                y1={y}
                x2={X_MIN}
                y2={y}
                stroke={isMajor ? '#52525B' : '#2E2E34'}
                strokeWidth="1"
              />
            );
          })}

          {/* Compact TDS Unit Header above Y-Axis */}
          <text
            x={X_MIN - 5}
            y={Y_TOP - 5}
            textAnchor="end"
            fill="#A1A1AA"
            fontSize="7.8"
            fontWeight="600"
            fontFamily="JetBrains Mono, monospace"
          >
            TDS%
          </text>

          {/* Primary Y-Axis Labels (TDS %) */}
          {PRIMARY_Y_TICKS.map((tds) => (
            <text
              key={`ylabel-${tds}`}
              x={X_MIN - 5}
              y={tdsToY(tds) + 3.5}
              textAnchor="end"
              fill="#8A8A96"
              fontSize="9.8"
              fontFamily="JetBrains Mono, monospace"
            >
              {tds.toFixed(2)}
            </text>
          ))}

          {/* Primary X-Axis Labels (EY %) */}
          {PRIMARY_X_TICKS.map((ey) => (
            <text
              key={`xlabel-${ey}`}
              x={eyToX(ey)}
              y={Y_BOT + 15.5}
              textAnchor="middle"
              fill="#8A8A96"
              fontSize="10"
              fontFamily="JetBrains Mono, monospace"
            >
              {ey}%
            </text>
          ))}

          <text
            x={X_MIN + PLOT_W / 2}
            y={SVG_H - 4}
            textAnchor="middle"
            fill="#A1A1AA"
            fontSize="8.2"
            fontWeight="600"
            style={{ letterSpacing: '0.1em' }}
          >
            EXTRACTION YIELD (EY %)
          </text>
        </g>

        {/* Live Floating Axis Coordinate Pills (Y-axis TDS & X-axis EY — 1:1 with dragCoords) */}
        <g className="pointer-events-none" style={{ transition: 'none' }}>
          {/* Y-Axis Live Pill */}
          <g>
            <line
              x1={X_MIN - 3}
              y1={puckY}
              x2={X_MIN + 2}
              y2={puckY}
              stroke={displayZoneColor}
              strokeWidth="1.5"
            />
            <rect
              x="1"
              y={yPillCenter - 8.5}
              width="38.5"
              height="17"
              rx="4.5"
              fill="#0B0C10"
              stroke={displayZoneColor}
              strokeWidth="1.25"
            />
            <text
              x="20.25"
              y={yPillCenter + 3.2}
              textAnchor="middle"
              fill="#FAFAFA"
              fontSize="9.2"
              fontWeight="700"
              fontFamily="JetBrains Mono, monospace"
            >
              {displayTDS.toFixed(2)}%
            </text>
          </g>

          {/* X-Axis Live Pill */}
          <g>
            <line
              x1={puckX}
              y1={Y_BOT - 2}
              x2={puckX}
              y2={Y_BOT + 4}
              stroke={displayZoneColor}
              strokeWidth="1.5"
            />
            <rect
              x={xPillCenter - 22}
              y={Y_BOT + 4}
              width="44"
              height="17"
              rx="4.5"
              fill="#0B0C10"
              stroke={displayZoneColor}
              strokeWidth="1.25"
            />
            <text
              x={xPillCenter}
              y={Y_BOT + 15.8}
              textAnchor="middle"
              fill="#FAFAFA"
              fontSize="9.2"
              fontWeight="700"
              fontFamily="JetBrains Mono, monospace"
            >
              {displayEY.toFixed(1)}%
            </text>
          </g>
        </g>

        {/* Multi-Ring Optical Beacon Puck (Zero transition for instant 1:1 tracking & zero snap-back) */}
        <g className="pointer-events-none transition-none" style={{ transition: 'none' }}>
          <circle
            cx={puckX}
            cy={puckY}
            r={draggingChart ? 21 : 18}
            fill="url(#scaBeaconGlow)"
            style={{ transition: 'none' }}
          />
          <circle
            cx={puckX}
            cy={puckY}
            r="18"
            fill="none"
            stroke={displayZoneColor}
            strokeWidth="0.75"
            strokeOpacity="0.24"
          />
          <circle
            cx={puckX}
            cy={puckY}
            r="10"
            fill="none"
            stroke={displayZoneColor}
            strokeWidth="1.5"
            strokeOpacity="0.92"
          />

          <line
            x1={puckX}
            y1={puckY - 13}
            x2={puckX}
            y2={puckY - 9.5}
            stroke={displayZoneColor}
            strokeWidth="1.15"
            strokeOpacity="0.85"
          />
          <line
            x1={puckX}
            y1={puckY + 9.5}
            x2={puckX}
            y2={puckY + 13}
            stroke={displayZoneColor}
            strokeWidth="1.15"
            strokeOpacity="0.85"
          />
          <line
            x1={puckX - 13}
            y1={puckY}
            x2={puckX - 9.5}
            y2={puckY}
            stroke={displayZoneColor}
            strokeWidth="1.15"
            strokeOpacity="0.85"
          />
          <line
            x1={puckX + 9.5}
            y1={puckY}
            x2={puckX + 13}
            y2={puckY}
            stroke={displayZoneColor}
            strokeWidth="1.15"
            strokeOpacity="0.85"
          />

          <circle
            cx={puckX}
            cy={puckY}
            r="5.5"
            fill={displayZoneColor}
            stroke="#070709"
            strokeWidth="1.6"
          />
          <circle cx={puckX} cy={puckY} r="1.4" fill="#070709" />
        </g>

        {/* Expanded Invisible Touch/Mouse Grab Target Around the Puck */}
        <circle
          cx={puckX}
          cy={puckY}
          r="28"
          fill="transparent"
          className="cursor-grab active:cursor-grabbing"
        />
      </svg>
    </div>
  );
};
