import React, { useMemo } from 'react';
import { Droplets, PauseCircle } from 'lucide-react';
import type { TimedPourStep } from '../types/coffee';
import { formatSeconds } from '../utils/extractionPhysics';

export interface PourStageProfile extends TimedPourStep {
  prevCum: number;
  pourStartSec: number;
  pourEndSec: number;
  pourDurationSec: number;
  flowRateGps: number;
}

export function buildPourStageProfiles(timerSchedule: TimedPourStep[]): PourStageProfile[] {
  const totalStages = timerSchedule.length;
  return timerSchedule.map((st, idx) => {
    const prevCum = Math.max(0, st.cum - st.add);
    const stageDuration = Math.max(1, st.endSec - st.startSec);

    if (st.add <= 0) {
      return {
        ...st,
        prevCum,
        pourStartSec: st.startSec,
        pourEndSec: st.startSec,
        pourDurationSec: 0,
        flowRateGps: 0,
      };
    }

    const text = `${st.label} ${st.action}`.toLowerCase();
    const isBloom = idx === 0 && (text.includes('bloom') || st.add <= 85);
    const isFinalStage = idx === totalStages - 1;

    // Realistic specialty V60 kettle flow rate (g/s) per stage character
    let idealRate = 6.5;
    if (isBloom) {
      idealRate = 5.0;
    } else if (
      text.includes('brisk') ||
      text.includes('fast') ||
      text.includes('agitation pour 1') ||
      text.includes('8 g/s')
    ) {
      idealRate = 7.5;
    } else if (
      text.includes('gentle') ||
      text.includes('gentler') ||
      text.includes('low-agitation') ||
      text.includes('slow')
    ) {
      idealRate = 5.5;
    } else if (text.includes('6–8 g/s') || text.includes('6-8 g/s')) {
      idealRate = 7.0;
    }

    let rawDur = st.add / idealRate;
    const overMatch = text.match(/over\s+(\d+)\s*s/);
    if (overMatch) {
      const explicitSec = parseInt(overMatch[1], 10);
      if (Number.isFinite(explicitSec) && explicitSec > 2) {
        rawDur = explicitSec;
      }
    }

    const maxPourWindow = isFinalStage
      ? Math.max(4, Math.min(stageDuration * 0.55, stageDuration - 12))
      : Math.max(3, stageDuration - Math.min(8, Math.max(3, Math.round(stageDuration * 0.2))));

    const effectiveMax = overMatch ? Math.max(3, stageDuration - 1) : maxPourWindow;
    const pourDurationSec = Math.max(2, Math.min(rawDur, effectiveMax));
    const flowRateGps = Number((st.add / pourDurationSec).toFixed(1));

    return {
      ...st,
      prevCum,
      pourStartSec: st.startSec,
      pourEndSec: st.startSec + pourDurationSec,
      pourDurationSec,
      flowRateGps,
    };
  });
}

export interface LivePourState {
  liveWeight: number;
  activeFlowRate: number;
  isPouring: boolean;
  isComplete: boolean;
  statusLabel: string;
  stopHint: string;
  currentProfile: PourStageProfile | null;
}

export function evaluateLivePourState(
  profiles: PourStageProfile[],
  smoothTime: number,
  timerRunning: boolean,
  totalWater: number,
  totalDrawdownSec: number,
): LivePourState {
  if (profiles.length === 0) {
    return {
      liveWeight: 0,
      activeFlowRate: 0,
      isPouring: false,
      isComplete: false,
      statusLabel: 'READY',
      stopHint: `Target ${totalWater}g`,
      currentProfile: null,
    };
  }

  const finalCum = Math.max(totalWater, profiles[profiles.length - 1].cum);

  // Idle before Start
  if (smoothTime <= 0 && !timerRunning) {
    const first = profiles[0];
    return {
      liveWeight: 0,
      activeFlowRate: 0,
      isPouring: false,
      isComplete: false,
      statusLabel: 'READY',
      stopHint:
        first.add > 0
          ? `First pour: ${first.cum}g at ${first.flowRateGps.toFixed(1)} g/s`
          : `Target ${finalCum}g`,
      currentProfile: first,
    };
  }

  // Find active stage for smoothTime
  let current = profiles[0];
  let currentIdx = 0;
  for (let i = 0; i < profiles.length; i++) {
    if (smoothTime >= profiles[i].startSec) {
      current = profiles[i];
      currentIdx = i;
    }
  }

  const nextProfile = profiles[currentIdx + 1] ?? null;
  const isFinalWeightReached = smoothTime >= current.pourEndSec && current.cum >= finalCum;

  if (current.pourDurationSec > 0 && smoothTime >= current.pourStartSec && smoothTime < current.pourEndSec) {
    const frac = Math.min(
      1,
      Math.max(0, (smoothTime - current.pourStartSec) / current.pourDurationSec),
    );
    const liveWeight = current.prevCum + current.add * frac;
    const stopSec = Math.round(current.pourEndSec);
    return {
      liveWeight,
      activeFlowRate: current.flowRateGps,
      isPouring: true,
      isComplete: false,
      statusLabel: timerRunning ? 'POURING' : 'PAUSED',
      stopHint: `Stop at ${current.cum}g (${formatSeconds(stopSec)})`,
      currentProfile: current,
    };
  }

  // Flat plateau: rest/bloom or final drawdown
  if (isFinalWeightReached) {
    const complete = smoothTime >= totalDrawdownSec;
    return {
      liveWeight: current.cum,
      activeFlowRate: 0,
      isPouring: false,
      isComplete: complete,
      statusLabel: complete ? 'DRAWDOWN DONE' : 'STOP POUR · DRAWDOWN',
      stopHint: complete
        ? `Final weight ${current.cum}g reached`
        : `Hold at ${current.cum}g until ${formatSeconds(totalDrawdownSec)}`,
      currentProfile: current,
    };
  }

  return {
    liveWeight: current.cum,
    activeFlowRate: 0,
    isPouring: false,
    isComplete: false,
    statusLabel: 'STOP POUR',
    stopHint: nextProfile
      ? `Hold ${current.cum}g · next pour at ${nextProfile.time}`
      : `Hold at ${current.cum}g`,
    currentProfile: current,
  };
}

interface VirtualPourSimulatorProps {
  profiles: PourStageProfile[];
  smoothTime: number;
  timerRunning: boolean;
  totalWater: number;
  totalDrawdownSec: number;
  className?: string;
}

interface CurvePt {
  t: number;
  w: number;
}

export const VirtualPourSimulator: React.FC<VirtualPourSimulatorProps> = ({
  profiles,
  smoothTime,
  timerRunning,
  totalWater,
  totalDrawdownSec,
  className = '',
}) => {
  const finalTargetWeight = useMemo(() => {
    const lastCum = profiles.length > 0 ? profiles[profiles.length - 1].cum : totalWater;
    return Math.max(1, totalWater, lastCum);
  }, [profiles, totalWater]);

  const totalTimeSec = useMemo(() => {
    const lastEnd = profiles.length > 0 ? profiles[profiles.length - 1].endSec : totalDrawdownSec;
    return Math.max(10, totalDrawdownSec, lastEnd);
  }, [profiles, totalDrawdownSec]);

  const live = useMemo(
    () =>
      evaluateLivePourState(
        profiles,
        smoothTime,
        timerRunning,
        finalTargetWeight,
        totalDrawdownSec,
      ),
    [profiles, smoothTime, timerRunning, finalTargetWeight, totalDrawdownSec],
  );

  // Build exact staircase vertices (t, w) for the full recipe
  const fullCurvePoints = useMemo<CurvePt[]>(() => {
    const pts: CurvePt[] = [{ t: 0, w: 0 }];
    let lastT = 0;
    let lastW = 0;

    for (const p of profiles) {
      if (p.startSec > lastT) {
        pts.push({ t: p.startSec, w: lastW });
        lastT = p.startSec;
      }
      if (p.pourDurationSec > 0) {
        pts.push({ t: p.pourEndSec, w: p.cum });
        lastT = p.pourEndSec;
        lastW = p.cum;
      } else if (p.cum !== lastW) {
        pts.push({ t: p.startSec, w: p.cum });
        lastW = p.cum;
      }
      if (p.endSec > lastT) {
        pts.push({ t: p.endSec, w: lastW });
        lastT = p.endSec;
      }
    }

    if (lastT < totalTimeSec) {
      pts.push({ t: totalTimeSec, w: lastW });
    }
    return pts;
  }, [profiles, totalTimeSec]);

  // SVG coordinate projection
  const svgW = 360;
  const svgH = 114;
  const padL = 34;
  const padR = 12;
  const padT = 12;
  const padB = 22;
  const plotW = svgW - padL - padR;
  const plotH = svgH - padT - padB;

  const xOf = (t: number) =>
    padL + (Math.min(totalTimeSec, Math.max(0, t)) / totalTimeSec) * plotW;
  const yOf = (w: number) =>
    padT + (1 - Math.min(finalTargetWeight, Math.max(0, w)) / finalTargetWeight) * plotH;

  const fullPathD = useMemo(() => {
    if (fullCurvePoints.length === 0) return '';
    return fullCurvePoints
      .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${xOf(pt.t).toFixed(2)} ${yOf(pt.w).toFixed(2)}`)
      .join(' ');
  }, [fullCurvePoints, totalTimeSec, finalTargetWeight]);

  // Completed portion of the staircase up to clampedTime
  const clampedTime = Math.min(totalTimeSec, Math.max(0, smoothTime));
  const { completedPathD, completedAreaD } = useMemo(() => {
    if (clampedTime <= 0 || fullCurvePoints.length === 0) {
      return { completedPathD: '', completedAreaD: '' };
    }
    const pts: CurvePt[] = [fullCurvePoints[0]];
    for (let i = 1; i < fullCurvePoints.length; i++) {
      const prev = fullCurvePoints[i - 1];
      const curr = fullCurvePoints[i];
      if (curr.t < clampedTime) {
        pts.push(curr);
      } else {
        const span = curr.t - prev.t;
        const frac = span > 0 ? Math.min(1, Math.max(0, (clampedTime - prev.t) / span)) : 1;
        const interpW = prev.w + (curr.w - prev.w) * frac;
        pts.push({ t: clampedTime, w: interpW });
        break;
      }
    }

    const line = pts
      .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${xOf(pt.t).toFixed(2)} ${yOf(pt.w).toFixed(2)}`)
      .join(' ');

    const baselineY = yOf(0).toFixed(2);
    const startX = xOf(pts[0].t).toFixed(2);
    const endX = xOf(pts[pts.length - 1].t).toFixed(2);
    const area = `${line} L ${endX} ${baselineY} L ${startX} ${baselineY} Z`;

    return { completedPathD: line, completedAreaD: area };
  }, [clampedTime, fullCurvePoints, totalTimeSec, finalTargetWeight]);

  const dotX = xOf(clampedTime);
  const dotY = yOf(live.liveWeight);
  const midTimeSec = Math.round(totalTimeSec / 2);
  const halfWeight = Math.round(finalTargetWeight / 2);

  return (
    <section
      aria-label="Virtual Pour Simulator and Flow-Rate Pacer"
      className={`w-full max-w-2xl mx-auto rounded-3xl p-4 sm:p-5 phone-land:p-4 bg-[#181615]/95 border border-[rgba(255,245,235,0.08)] shadow-[0_14px_34px_rgba(0,0,0,0.45)] space-y-3.5 phone-land:space-y-3 ${className}`}
    >
      {/* Top Strip: Title + Live Stage Cue */}
      <div className="flex items-center justify-between gap-2">
        <span className="text-[10px] font-mono uppercase tracking-[0.16em] text-zinc-400">
          Virtual Pour Simulator
        </span>
        <span className="text-[11px] font-mono text-zinc-400 truncate">{live.stopHint}</span>
      </div>

      {/* Live Telemetry Row: Target Scale Weight + Target Flow Rate */}
      <div className="grid grid-cols-2 gap-2.5 font-mono">
        {/* Live Target Scale Weight */}
        <div className="scale-bezel rounded-2xl p-3 sm:p-3.5 border border-white/[0.08]">
          <div className="flex items-center justify-between gap-1">
            <span className="text-[10px] tracking-wider text-zinc-500 uppercase">
              Target Scale
            </span>
            <span className="text-[10px] text-zinc-500">/ {finalTargetWeight}g</span>
          </div>
          <div className="mt-1 flex items-baseline gap-1">
            <span className="text-3xl sm:text-4xl font-bold tracking-tight text-zinc-50 tabular-nums leading-none">
              {live.liveWeight.toFixed(1)}
            </span>
            <span className="text-sm font-medium text-zinc-400">g</span>
          </div>
        </div>

        {/* Target Flow Rate Readout */}
        <div
          className={`scale-bezel rounded-2xl p-3 sm:p-3.5 border transition-colors ${
            live.isPouring && timerRunning
              ? 'border-[#C86D44]/60 bg-[#C86D44]/[0.08]'
              : 'border-white/[0.08]'
          }`}
        >
          <div className="flex items-center justify-between gap-1">
            <span className="text-[10px] tracking-wider text-zinc-500 uppercase">Flow Rate</span>
            {live.isPouring && timerRunning ? (
              <Droplets className="w-3.5 h-3.5 text-[#FF9466]" />
            ) : (
              <PauseCircle className="w-3.5 h-3.5 text-zinc-500" />
            )}
          </div>
          <div className="mt-1 flex items-baseline gap-1">
            <span
              className={`text-3xl sm:text-4xl font-bold tracking-tight tabular-nums leading-none transition-colors ${
                live.isPouring && timerRunning ? 'text-[#FF9466]' : 'text-zinc-200'
              }`}
            >
              {live.activeFlowRate.toFixed(1)}
            </span>
            <span className="text-xs font-medium text-zinc-400">g/s</span>
          </div>
          <div
            className={`mt-1 text-[10px] font-semibold tracking-wider uppercase truncate ${
              live.isPouring && timerRunning
                ? 'text-[#E59670]'
                : live.isComplete
                  ? 'text-emerald-400'
                  : 'text-zinc-500'
            }`}
          >
            {live.statusLabel}
          </div>
        </div>
      </div>

      {/* Compact Horizontal SVG Staircase Pour Curve (Mass vs. Time) */}
      <div className="rounded-2xl bg-[#11100F] border border-white/[0.06] px-2 pt-2 pb-1 phone-land:flex-1 phone-land:flex phone-land:items-center">
        <svg
          viewBox={`0 0 ${svgW} ${svgH}`}
          className="w-full h-auto block overflow-visible"
          role="img"
          aria-label={`Pour curve targeting ${finalTargetWeight} grams over ${formatSeconds(totalTimeSec)}`}
        >
          <defs>
            <linearGradient id="pourCurveAreaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#E86F3A" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#E86F3A" stopOpacity="0.02" />
            </linearGradient>
            <linearGradient id="pourCurveStrokeGrad" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#C86D44" />
              <stop offset="100%" stopColor="#FF9466" />
            </linearGradient>
          </defs>

          {/* Subtle Y-axis horizontal grid lines (0g, 50%, 100%) */}
          {[
            { w: finalTargetWeight, label: `${finalTargetWeight}g` },
            { w: halfWeight, label: `${halfWeight}g` },
            { w: 0, label: '0g' },
          ].map((tick) => {
            const y = yOf(tick.w);
            return (
              <g key={tick.label}>
                <line
                  x1={padL}
                  y1={y}
                  x2={svgW - padR}
                  y2={y}
                  stroke="rgba(255,255,255,0.06)"
                  strokeDasharray={tick.w === 0 ? undefined : '2 3'}
                />
                <text
                  x={padL - 5}
                  y={y + 3}
                  textAnchor="end"
                  fill="#71717A"
                  fontSize="8.5"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {tick.label}
                </text>
              </g>
            );
          })}

          {/* X-axis Time Labels */}
          {[
            { t: 0, anchor: 'start' as const },
            { t: midTimeSec, anchor: 'middle' as const },
            { t: totalTimeSec, anchor: 'end' as const },
          ].map((tick) => (
            <text
              key={tick.t}
              x={xOf(tick.t)}
              y={svgH - 5}
              textAnchor={tick.anchor}
              fill="#71717A"
              fontSize="8.5"
              fontFamily="JetBrains Mono, monospace"
            >
              {formatSeconds(tick.t)}
            </text>
          ))}

          {/* Full Planned Recipe Staircase Curve */}
          <path
            d={fullPathD}
            fill="none"
            stroke="rgba(255,245,235,0.18)"
            strokeWidth="2"
            strokeLinejoin="round"
            strokeLinecap="round"
          />

          {/* Stop-Pour Knee Markers (show where each ramp ends and flat plateau begins) */}
          {profiles
            .filter((p) => p.add > 0)
            .map((p) => (
              <circle
                key={`knee-${p.idx}`}
                cx={xOf(p.pourEndSec)}
                cy={yOf(p.cum)}
                r="2.2"
                fill="#11100F"
                stroke="rgba(255,245,235,0.34)"
                strokeWidth="1.2"
              />
            ))}

          {/* Completed Shaded Area + Active Terracotta Progress Curve */}
          {completedAreaD && <path d={completedAreaD} fill="url(#pourCurveAreaGrad)" />}
          {completedPathD && (
            <path
              d={completedPathD}
              fill="none"
              stroke="url(#pourCurveStrokeGrad)"
              strokeWidth="2.4"
              strokeLinejoin="round"
              strokeLinecap="round"
            />
          )}

          {/* Vertical Elapsed Guide Hairline */}
          <line
            x1={dotX}
            y1={dotY}
            x2={dotX}
            y2={yOf(0)}
            stroke={live.isPouring && timerRunning ? 'rgba(255,148,102,0.45)' : 'rgba(255,255,255,0.16)'}
            strokeWidth="1"
            strokeDasharray="2 2"
          />

          {/* Live Tracking Dot */}
          {live.isPouring && timerRunning && (
            <circle
              cx={dotX}
              cy={dotY}
              r="8"
              fill="rgba(232,111,58,0.24)"
              className="animate-pulse"
            />
          )}
          <circle
            cx={dotX}
            cy={dotY}
            r="4.2"
            fill={live.isPouring && timerRunning ? '#FF9466' : '#F5F2EE'}
            stroke="#11100F"
            strokeWidth="1.8"
          />
        </svg>
      </div>
    </section>
  );
};
