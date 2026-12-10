import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, BellRing, Droplets, NotebookPen, Pause, Play, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import type {
  AxleMode,
  BrewMath,
  BrewMethod,
  CompositeBean,
  ExtractionModel,
  TimedPourStep,
} from '../types/coffee';
import { MASAI_RED_TEXT_STYLE, formatClicksUnit, toDisplayClicks } from '../utils/axleMode';
import { formatSeconds } from '../utils/extractionPhysics';
import {
  VirtualPourSimulator,
  buildPourStageProfiles,
  type PourStageProfile,
} from '../components/VirtualPourSimulator';

interface BrewTimerScreenProps {
  axleMode: AxleMode;
  activeMethod: BrewMethod;
  compositeBean: CompositeBean;
  brewMath: BrewMath;
  model: ExtractionModel;
  timerSchedule: TimedPourStep[];
  activeTimerStageIdx: number;
  activeTimerStage: TimedPourStep | null;
  nextTimerStage: TimedPourStep | null;
  elapsedSec: number;
  timerRunning: boolean;
  soundEnabled: boolean;
  wakeLockActive: boolean;
  onToggleSound: () => void;
  onStartOrResume: () => void;
  onPause: () => void;
  onReset: () => void;
  onJumpToStep: (stepIdx: number, startSec: number) => void;
  onBackToLab: () => void;
  backLabel: string;
  onOpenPostBrewLog: () => void;
}

export const BrewTimerScreen: React.FC<BrewTimerScreenProps> = ({
  axleMode,
  activeMethod,
  compositeBean,
  brewMath,
  model,
  timerSchedule,
  activeTimerStageIdx,
  activeTimerStage: _activeTimerStage,
  nextTimerStage,
  elapsedSec,
  timerRunning,
  soundEnabled,
  wakeLockActive,
  onToggleSound,
  onStartOrResume,
  onPause,
  onReset,
  onJumpToStep,
  onBackToLab,
  backLabel,
  onOpenPostBrewLog,
}) => {
  // High-resolution sub-second clock locked to Start, Pause, Reset, and Jump-to-step
  const [smoothTime, setSmoothTime] = useState<number>(elapsedSec);
  const smoothTimeRef = useRef<number>(elapsedSec);
  const anchorSecRef = useRef<number>(elapsedSec);
  const anchorPerfRef = useRef<number>(typeof performance !== 'undefined' ? performance.now() : 0);

  useEffect(() => {
    const perfNow = performance.now();
    if (elapsedSec === 0 || Math.abs(elapsedSec - smoothTimeRef.current) > 1.25) {
      anchorSecRef.current = elapsedSec;
      anchorPerfRef.current = perfNow;
      smoothTimeRef.current = elapsedSec;
      setSmoothTime(elapsedSec);
    } else if (timerRunning) {
      anchorSecRef.current = elapsedSec;
      anchorPerfRef.current = perfNow;
    }
  }, [elapsedSec, timerRunning]);

  useEffect(() => {
    if (!timerRunning) {
      if (elapsedSec === 0) {
        smoothTimeRef.current = 0;
        anchorSecRef.current = 0;
        setSmoothTime(0);
      }
      return;
    }

    anchorSecRef.current = Math.max(elapsedSec, smoothTimeRef.current);
    anchorPerfRef.current = performance.now();

    let rafId = 0;
    const tick = () => {
      const deltaSec = Math.min(0.99, Math.max(0, (performance.now() - anchorPerfRef.current) / 1000));
      const next = anchorSecRef.current + deltaSec;
      smoothTimeRef.current = next;
      setSmoothTime(next);
      rafId = window.requestAnimationFrame(tick);
    };
    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [timerRunning, elapsedSec]);

  const pourProfiles = useMemo<PourStageProfile[]>(
    () => buildPourStageProfiles(timerSchedule),
    [timerSchedule],
  );

  const activeProfile = pourProfiles[activeTimerStageIdx] ?? null;
  const nextProfile = pourProfiles[activeTimerStageIdx + 1] ?? null;

  // Smart Auto-Vanishing Notification Banner:
  // - Appears T - 5s before the next step (countdown + upcoming step + stop weight + flow rate)
  // - Stays visible T to T + 4s after a step starts to confirm launch, then auto-vanishes
  const smartBanner = useMemo(() => {
    if (!timerRunning && elapsedSec === 0) return null;

    if (nextProfile) {
      const remaining = nextProfile.startSec - elapsedSec;
      if (remaining >= 1 && remaining <= 5) {
        return {
          mode: 'upcoming' as const,
          key: `banner-stage-${nextProfile.idx}`,
          stageIdx: nextProfile.idx,
          badge: `Next in ${remaining}s`,
          label: nextProfile.label,
          targetWeight: nextProfile.cum,
          flowRateGps: nextProfile.flowRateGps,
          action: nextProfile.action,
        };
      }
    }

    if (activeProfile) {
      const sinceStart = elapsedSec - activeProfile.startSec;
      if (sinceStart >= 0 && sinceStart <= 4) {
        return {
          mode: 'started' as const,
          key: `banner-stage-${activeProfile.idx}`,
          stageIdx: activeProfile.idx,
          badge: activeProfile.flowRateGps > 0 ? 'Pour Now' : 'Active Step',
          label: activeProfile.label,
          targetWeight: activeProfile.cum,
          flowRateGps: activeProfile.flowRateGps,
          action: activeProfile.action,
        };
      }
    }

    return null;
  }, [timerRunning, elapsedSec, activeProfile, nextProfile]);

  // Subtle 15ms haptic pulse once when entering the T - 5s window for an upcoming step
  const lastHapticStageRef = useRef<number | null>(null);
  useEffect(() => {
    if (elapsedSec === 0) {
      lastHapticStageRef.current = null;
      return;
    }
    if (
      timerRunning &&
      smartBanner?.mode === 'upcoming' &&
      lastHapticStageRef.current !== smartBanner.stageIdx
    ) {
      lastHapticStageRef.current = smartBanner.stageIdx;
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        try {
          navigator.vibrate(15);
        } catch {
          // Ignore browsers that disallow vibration
        }
      }
    }
  }, [timerRunning, elapsedSec, smartBanner]);

  const overallProgress = Math.min(
    1,
    Math.max(0, elapsedSec / Math.max(1, model.activeDrawdownSec)),
  );
  const overallProgressPct = Math.round(overallProgress * 100);

  const ringRadius = 152;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringStrokeDashoffset = ringCircumference * (1 - overallProgress);

  return (
    <div className="flex flex-col justify-between gap-5 pb-24">
      {/* Minimal Distraction-Free Top Utility Bar */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={onBackToLab}
            aria-label={`Back to ${backLabel}`}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-300 hover:text-zinc-100 bg-[#111216]/80 border border-white/[0.08] hover:border-white/[0.16] px-3 py-1.5 rounded-xl shrink-0 active:scale-[0.97] transition-all whitespace-nowrap cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{backLabel}</span>
          </button>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-zinc-100 truncate">{activeMethod.name}</p>
            <p className="text-[11px] text-zinc-500 truncate">
              <span>{compositeBean.title} · </span>
              <span
                className={`font-mono ${
                  axleMode === 'redclix' ? 'font-semibold' : 'text-[#F4F4F6]'
                }`}
                style={axleMode === 'redclix' ? MASAI_RED_TEXT_STYLE : undefined}
              >
                {toDisplayClicks(model.activeClicks, axleMode)}{' '}
                {formatClicksUnit(axleMode, toDisplayClicks(model.activeClicks, axleMode))}
              </span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {wakeLockActive && (
            <span className="text-[10px] font-mono text-emerald-400 bg-[#111216]/80 border border-emerald-500/35 px-2.5 py-1.5 rounded-xl whitespace-nowrap">
              Screen Awake
            </span>
          )}
          <button
            type="button"
            onClick={onToggleSound}
            aria-label={soundEnabled ? 'Mute chimes' : 'Enable chimes'}
            className={`inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-xl border active:scale-[0.97] transition-all whitespace-nowrap ${
              soundEnabled
                ? 'bg-[#E86F3A]/15 backdrop-blur-md border-[#E86F3A]/80 shadow-[0_0_20px_rgba(232,111,58,0.22)] text-[#FF9466] font-semibold'
                : 'bg-[#111216]/80 border-white/[0.06] hover:border-white/[0.14] text-zinc-500'
            }`}
          >
            {soundEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
            <span>{soundEnabled ? 'Chime On' : 'Muted'}</span>
          </button>
        </div>
      </div>

      {/* BREW STAND COCKPIT (2-column grid in landscape; centered vertical stack in portrait) */}
      <div className="flex flex-col gap-5 phone-land:grid phone-land:grid-cols-2 phone-land:gap-5 phone-land:items-center">
      {/* LEFT HALF (Landscape): CENTERED STUDIO BREW DIAL + STAGE + BANNER + TRANSPORT CONTROLS */}
      <div className="relative flex flex-col items-center justify-center text-center phone-land:w-full phone-land:gap-3">
        {/* Ambient radial terracotta glow behind the circular dial */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[340px] h-[340px] sm:w-[420px] sm:h-[420px] phone-land:w-[260px] phone-land:h-[260px] rounded-full"
          style={{
            background:
              'radial-gradient(circle, rgba(232,111,58,0.18) 0%, rgba(232,111,58,0.04) 48%, rgba(7,7,9,0) 74%)',
          }}
        />

        {/* Large Animated SVG Circular Progress Ring */}
        <div className="relative z-10 w-full max-w-[332px] sm:max-w-[368px] phone-land:max-w-[200px] phone-land-wide:max-w-[232px] aspect-square flex items-center justify-center">
          <svg
            viewBox="0 0 340 340"
            className="w-full h-full -rotate-90 block"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="focusRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#C25222" />
                <stop offset="50%" stopColor="#E86F3A" />
                <stop offset="100%" stopColor="#FF9466" />
              </linearGradient>
              <filter id="focusRingGlow" x="-20%" y="-20%" width="140%" height="140%">
                <feGaussianBlur stdDeviation="4.5" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            {/* 60 Machined Perimeter Ticks */}
            {Array.from({ length: 60 }).map((_, idx) => {
              const angle = (idx / 60) * Math.PI * 2;
              const isMajor = idx % 5 === 0;
              const rOuter = 166;
              const rInner = isMajor ? 158.5 : 162;
              const x1 = 170 + Math.cos(angle) * rInner;
              const y1 = 170 + Math.sin(angle) * rInner;
              const x2 = 170 + Math.cos(angle) * rOuter;
              const y2 = 170 + Math.sin(angle) * rOuter;
              const tickLit = idx / 60 <= overallProgress && elapsedSec > 0;
              return (
                <line
                  key={idx}
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  stroke={
                    tickLit
                      ? '#FF9466'
                      : isMajor
                      ? 'rgba(255,255,255,0.22)'
                      : 'rgba(255,255,255,0.08)'
                  }
                  strokeWidth={isMajor ? 1.8 : 1}
                  strokeLinecap="round"
                />
              );
            })}

            {/* Track Circle */}
            <circle
              cx="170"
              cy="170"
              r={ringRadius}
              fill="rgba(7,7,9,0.62)"
              stroke="rgba(255,255,255,0.08)"
              strokeWidth="7.5"
            />

            {/* Smooth Animated Progress Arc */}
            <circle
              cx="170"
              cy="170"
              r={ringRadius}
              fill="none"
              stroke="url(#focusRingGrad)"
              strokeWidth="7.5"
              strokeLinecap="round"
              strokeDasharray={ringCircumference}
              strokeDashoffset={ringStrokeDashoffset}
              filter="url(#focusRingGlow)"
              style={{ transition: 'stroke-dashoffset 0.35s cubic-bezier(0.16, 1, 0.3, 1)' }}
            />
          </svg>

          {/* Centered Oversized Luminous Terracotta Timer */}
          <div className="absolute inset-0 flex flex-col items-center justify-center px-4">
            <span className="text-[10px] phone-land:text-[9px] font-mono tracking-widest text-zinc-500 mb-1">
              TARGET {model.formattedDrawdown}
            </span>
            <div className="text-8xl sm:text-9xl phone-land:text-5xl phone-land-wide:text-6xl font-mono font-bold tracking-tighter leading-none text-[#FF9466] drop-shadow-[0_0_28px_rgba(232,111,58,0.45)]">
              {formatSeconds(elapsedSec)}
            </div>
            <span className="mt-2.5 phone-land:mt-1.5 text-[11px] phone-land:text-[10px] font-mono text-zinc-400">
              {elapsedSec === 0 && !timerRunning
                ? 'Ready to brew'
                : elapsedSec > model.activeDrawdownSec
                ? `Target reached · +${elapsedSec - model.activeDrawdownSec}s`
                : elapsedSec === model.activeDrawdownSec
                ? 'Target drawdown reached'
                : nextTimerStage
                ? `Next pour in ${Math.max(0, nextTimerStage.startSec - elapsedSec)}s`
                : `${overallProgressPct}% · Final drawdown`}
            </span>
          </div>
        </div>

        {/* Landscape Current Stage Instruction & Auto-Vanishing Smart Step Banner inside Left Half */}
        <div className="hidden phone-land:block relative z-10 w-full">
          <AnimatePresence mode="wait" initial={false}>
            {smartBanner ? (
              <motion.div
                key={`land-${smartBanner.key}`}
                role="status"
                aria-live="polite"
                initial={{ opacity: 0, y: -8, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -6, scale: 0.97 }}
                transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                className={`w-full rounded-2xl px-3.5 py-2.5 border backdrop-blur-md text-left ${
                  smartBanner.mode === 'upcoming'
                    ? 'bg-[#C86D44]/15 border-[#E86F3A]/65'
                    : 'bg-[#181615]/95 border-[#FF9466]/55'
                }`}
              >
                <div className="flex items-center justify-between gap-2.5">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className={`inline-flex items-center gap-1 text-[10px] font-mono font-bold px-2 py-0.5 rounded-lg shrink-0 ${
                        smartBanner.mode === 'upcoming'
                          ? 'bg-[#E86F3A] text-[#070709]'
                          : 'bg-[#E86F3A]/20 text-[#FF9466] border border-[#E86F3A]/50'
                      }`}
                    >
                      {smartBanner.mode === 'upcoming' ? (
                        <BellRing className="w-3 h-3" />
                      ) : (
                        <Droplets className="w-3 h-3" />
                      )}
                      <span>{smartBanner.badge}</span>
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-zinc-50 truncate">
                        {smartBanner.label}
                      </p>
                      <p className="text-[10px] text-zinc-400 truncate">{smartBanner.action}</p>
                    </div>
                  </div>
                  <div className="text-right font-mono shrink-0">
                    <div className="text-xs font-bold text-[#FF9466] leading-tight">
                      → {smartBanner.targetWeight}g
                    </div>
                    <div className="text-[10px] text-zinc-300">
                      {smartBanner.flowRateGps > 0
                        ? `${smartBanner.flowRateGps.toFixed(1)} g/s`
                        : 'Swirl / Rest'}
                    </div>
                  </div>
                </div>
              </motion.div>
            ) : activeProfile ? (
              <div
                key={`land-stage-${activeProfile.idx}`}
                className="w-full rounded-2xl px-3.5 py-2 bg-[#181615]/85 border border-white/[0.07] text-left flex items-center justify-between gap-2.5"
              >
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-zinc-100 truncate">
                    {activeProfile.label}
                  </p>
                  <p className="text-[10px] text-zinc-400 truncate">{activeProfile.action}</p>
                </div>
                <span className="font-mono text-xs font-bold text-[#FF9466] shrink-0">
                  {activeProfile.cum}g
                </span>
              </div>
            ) : null}
          </AnimatePresence>
        </div>

        {/* Transport Controls Directly Under Ring */}
        <div className="relative z-10 mt-5 phone-land:mt-0 w-full max-w-sm phone-land:max-w-none grid grid-cols-3 gap-2.5">
          {!timerRunning ? (
            <motion.button
              type="button"
              whileTap={{ scale: 0.97 }}
              onClick={onStartOrResume}
              className="col-span-2 py-3.5 px-5 rounded-2xl bg-[#E86F3A] hover:bg-[#F47E4A] active:bg-[#C25222] text-[#070709] font-semibold text-sm transition-colors flex items-center justify-center gap-2 shadow-[inset_0_1px_0_rgba(255,255,255,0.3),0_0_26px_rgba(232,111,58,0.36)] cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>{elapsedSec === 0 ? 'Start Brew' : 'Resume'}</span>
            </motion.button>
          ) : (
            <motion.button
              type="button"
              whileTap={{ scale: 0.97 }}
              onClick={onPause}
              className="col-span-2 py-3.5 px-5 rounded-2xl bg-white/[0.1] hover:bg-white/[0.15] border border-white/[0.12] text-zinc-100 font-semibold text-sm transition-colors flex items-center justify-center gap-2 cursor-pointer"
            >
              <Pause className="w-4 h-4 fill-current" />
              <span>Pause</span>
            </motion.button>
          )}
          <motion.button
            type="button"
            whileTap={{ scale: 0.97 }}
            onClick={onReset}
            className="py-3.5 px-4 rounded-2xl bg-[#111216] border border-white/[0.09] hover:border-white/[0.18] text-zinc-300 hover:text-zinc-100 font-medium text-xs transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </motion.button>
        </div>
      </div>

      {/* RIGHT HALF (Landscape): FULL-HEIGHT REAL-TIME VIRTUAL POUR SIMULATOR & FLOW-RATE PACER */}
      <div className="w-full phone-land:h-full phone-land:flex phone-land:flex-col phone-land:justify-center">
        <VirtualPourSimulator
          profiles={pourProfiles}
          smoothTime={smoothTime}
          timerRunning={timerRunning}
          totalWater={brewMath.totalWater}
          totalDrawdownSec={model.activeDrawdownSec}
          className="phone-land:max-w-none phone-land:h-full phone-land:flex phone-land:flex-col phone-land:justify-between"
        />
      </div>
      </div>

      {/* 2. AUTO-VANISHING SMART STEP NOTIFICATION BANNER (Portrait position — in landscape shown inside Left Half) */}
      <div className="phone-land:hidden">
      <AnimatePresence initial={false}>
        {smartBanner && (
          <motion.div
            key={smartBanner.key}
            role="status"
            aria-live="polite"
            initial={{ opacity: 0, y: -12, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.97 }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            className={`w-full max-w-2xl mx-auto rounded-2xl px-4 py-3.5 border backdrop-blur-md shadow-[0_12px_30px_rgba(0,0,0,0.45)] ${
              smartBanner.mode === 'upcoming'
                ? 'bg-[#C86D44]/15 border-[#E86F3A]/65'
                : 'bg-[#181615]/95 border-[#FF9466]/55'
            }`}
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <span
                  className={`inline-flex items-center gap-1.5 text-[11px] font-mono font-bold px-2.5 py-1 rounded-xl shrink-0 ${
                    smartBanner.mode === 'upcoming'
                      ? 'bg-[#E86F3A] text-[#070709]'
                      : 'bg-[#E86F3A]/20 text-[#FF9466] border border-[#E86F3A]/50'
                  }`}
                >
                  {smartBanner.mode === 'upcoming' ? (
                    <BellRing className="w-3 h-3" />
                  ) : (
                    <Droplets className="w-3 h-3" />
                  )}
                  <span>{smartBanner.badge}</span>
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-zinc-50 truncate">
                    {smartBanner.label}
                  </p>
                  <p className="text-[11px] text-zinc-400 truncate">{smartBanner.action}</p>
                </div>
              </div>

              <div className="text-right font-mono shrink-0">
                <div className="text-sm sm:text-base font-bold text-[#FF9466] leading-tight">
                  → {smartBanner.targetWeight}g
                </div>
                <div className="text-[11px] text-zinc-300 mt-0.5">
                  {smartBanner.flowRateGps > 0
                    ? `${smartBanner.flowRateGps.toFixed(1)} g/s`
                    : 'Swirl / Rest'}
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      </div>

      {/* FULL-WIDTH VERTICALLY STACKED POUR TIMELINE (2-column grid in landscape) */}
      <div className="w-full space-y-2.5">
        <div className="flex items-center justify-between text-[11px] font-mono text-zinc-500 px-1">
          <span>POUR TIMELINE</span>
          <span>Tap step to jump</span>
        </div>
        <div className="flex flex-col gap-2.5 phone-land:grid phone-land:grid-cols-2 phone-land:gap-2.5">
          {pourProfiles.map((st, idx) => {
            const isDone = elapsedSec >= st.endSec && idx < activeTimerStageIdx;
            const isCurrent = (timerRunning || elapsedSec > 0) && idx === activeTimerStageIdx;
            return (
              <button
                key={idx}
                type="button"
                onClick={() => onJumpToStep(idx, st.startSec)}
                className={`w-full text-left px-4 py-3.5 rounded-2xl flex items-center justify-between gap-4 active:scale-[0.99] transition-all cursor-pointer ${
                  isCurrent
                    ? 'bg-[#181615] border border-[#C86D44]/55'
                    : isDone
                      ? 'bg-[#111216]/50 border border-white/[0.05] opacity-55 hover:border-white/[0.14]'
                      : 'bg-[#111216]/80 border border-white/[0.06] hover:border-white/[0.14]'
                }`}
              >
                <div className="flex items-center gap-3.5 min-w-0 flex-1">
                  <span
                    className={`font-mono text-xs px-2.5 py-1 rounded-lg border shrink-0 ${
                      isCurrent
                        ? 'bg-[#C86D44]/15 border-[#C86D44]/50 text-[#FF9466]'
                        : 'bg-white/[0.05] border-transparent text-zinc-400'
                    }`}
                  >
                    {st.time}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-semibold truncate text-zinc-100">
                      {st.label}
                    </div>
                    <div className="text-xs truncate mt-0.5 text-zinc-400">
                      {st.action}
                    </div>
                  </div>
                </div>

                <div className="text-right font-mono shrink-0">
                  <div className="text-base font-bold leading-tight text-zinc-100">
                    {st.cum}g
                  </div>
                  <div className="text-[11px] mt-0.5 text-zinc-500">
                    {st.add > 0
                      ? `+${st.add}g · ${st.flowRateGps.toFixed(1)} g/s`
                      : 'Swirl'}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Solid Post-Brew Log CTA — Anchored at Bottom of Brew Tab */}
      <motion.button
        type="button"
        whileTap={{ scale: 0.97 }}
        onClick={onOpenPostBrewLog}
        className="w-full min-h-[76px] py-5 px-5 rounded-2xl bg-[#E86F3A] hover:bg-[#F47E4A] active:bg-[#C25222] text-[#070709] text-sm font-semibold transition-colors flex items-center justify-center gap-2.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.28),0_8px_24px_rgba(232,111,58,0.28)] cursor-pointer"
      >
        <NotebookPen className="w-4 h-4" />
        <span>Post-Brew Log</span>
      </motion.button>
    </div>
  );
};
