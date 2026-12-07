import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { NotebookPen, Pause, Play, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import type {
  BrewMath,
  BrewMethod,
  CompositeBean,
  ExtractionModel,
  TimedPourStep,
} from '../types/coffee';
import { formatSeconds } from '../utils/extractionPhysics';

interface BrewTimerScreenProps {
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
  onOpenPostBrewLog: () => void;
}

export const BrewTimerScreen: React.FC<BrewTimerScreenProps> = ({
  activeMethod,
  compositeBean,
  brewMath,
  model,
  timerSchedule,
  activeTimerStageIdx,
  activeTimerStage,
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
  onOpenPostBrewLog,
}) => {
  const isDrawdownFinished = elapsedSec >= model.activeDrawdownSec && model.activeDrawdownSec > 0;
  const overallProgress = Math.min(
    1,
    Math.max(0, elapsedSec / Math.max(1, model.activeDrawdownSec)),
  );
  const overallProgressPct = Math.round(overallProgress * 100);

  const stageProgress = activeTimerStage
    ? Math.min(
        100,
        Math.max(
          0,
          Math.round(
            ((elapsedSec - activeTimerStage.startSec) /
              Math.max(1, activeTimerStage.endSec - activeTimerStage.startSec)) *
              100,
          ),
        ),
      )
    : 0;

  const ringRadius = 152;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringStrokeDashoffset = ringCircumference * (1 - overallProgress);

  return (
    <div
      className={`flex flex-col justify-between gap-6 ${
        timerRunning && !isDrawdownFinished ? 'min-h-[calc(100vh-5.5rem)] pb-6' : 'pb-24'
      }`}
    >
      {/* Minimal Distraction-Free Top Utility Bar */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={onBackToLab}
            className="text-xs font-medium text-zinc-300 hover:text-zinc-100 bg-[#111216]/80 border border-white/[0.06] hover:border-white/[0.14] px-3 py-1.5 rounded-xl shrink-0 active:scale-[0.97] transition-all whitespace-nowrap"
          >
            ← Calibrate
          </button>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-zinc-100 truncate">{activeMethod.name}</p>
            <p className="text-[11px] text-zinc-500 truncate">{compositeBean.title}</p>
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

      {/* CENTERED STUDIO BREW DIAL — FULL-SCREEN FOCUS HERO */}
      <div className="relative flex flex-col items-center justify-center text-center">
        {/* Ambient radial terracotta glow behind the circular dial */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[340px] h-[340px] sm:w-[420px] sm:h-[420px] rounded-full"
          style={{
            background:
              'radial-gradient(circle, rgba(232,111,58,0.18) 0%, rgba(232,111,58,0.04) 48%, rgba(7,7,9,0) 74%)',
          }}
        />

        {/* Large Animated SVG Circular Progress Ring */}
        <div className="relative z-10 w-full max-w-[332px] sm:max-w-[368px] aspect-square flex items-center justify-center">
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
            <span className="text-[10px] font-mono tracking-widest text-zinc-500 mb-1">
              TARGET {model.formattedDrawdown}
            </span>
            <div className="text-8xl sm:text-9xl font-mono font-bold tracking-tighter leading-none text-[#FF9466] drop-shadow-[0_0_28px_rgba(232,111,58,0.45)]">
              {formatSeconds(elapsedSec)}
            </div>
            <span className="mt-2.5 text-[11px] font-mono text-zinc-400">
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

        {/* Transport Controls Directly Under Ring */}
        <div className="relative z-10 mt-5 w-full max-w-sm grid grid-cols-3 gap-2.5">
          {!timerRunning ? (
            <button
              type="button"
              onClick={onStartOrResume}
              className="col-span-2 py-3.5 px-5 rounded-2xl bg-[#E86F3A] hover:bg-[#F47E4A] active:bg-[#C25222] active:scale-[0.98] text-[#070709] font-semibold text-sm transition-all flex items-center justify-center gap-2 shadow-[inset_0_1px_0_rgba(255,255,255,0.3),0_0_26px_rgba(232,111,58,0.36)]"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>{elapsedSec === 0 ? 'Start Brew' : 'Resume'}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onPause}
              className="col-span-2 py-3.5 px-5 rounded-2xl bg-white/[0.1] hover:bg-white/[0.15] border border-white/[0.12] active:scale-[0.98] text-zinc-100 font-semibold text-sm transition-all flex items-center justify-center gap-2"
            >
              <Pause className="w-4 h-4 fill-current" />
              <span>Pause</span>
            </button>
          )}
          <button
            type="button"
            onClick={onReset}
            className="py-3.5 px-4 rounded-2xl bg-[#111216] border border-white/[0.09] hover:border-white/[0.18] active:scale-[0.98] text-zinc-300 hover:text-zinc-100 font-medium text-xs transition-all flex items-center justify-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>
        </div>
      </div>

      {/* SINGLE FLOATING ACTIVE POUR CARD — NEUTRAL DARK LAB SURFACE */}
      <div className="w-full max-w-2xl mx-auto">
        <AnimatePresence mode="wait" initial={false}>
          {activeTimerStage && (
            <motion.div
              key={`pour-stage-${activeTimerStageIdx}-${activeTimerStage.time}`}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
              className="rounded-3xl p-5 sm:p-6 bg-[#111216]/90 backdrop-blur-md border border-white/[0.1] shadow-[0_14px_34px_rgba(0,0,0,0.5)] space-y-4"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-mono uppercase tracking-wider text-zinc-400">
                  Step {activeTimerStageIdx + 1} / {timerSchedule.length} · {activeTimerStage.time}
                </span>
                {nextTimerStage &&
                Math.max(0, nextTimerStage.startSec - elapsedSec) <= 5 &&
                timerRunning ? (
                  <span className="text-[11px] font-mono font-bold bg-zinc-100 text-[#070709] px-3 py-1 rounded-full animate-pulse">
                    POUR IN {Math.max(0, nextTimerStage.startSec - elapsedSec)}S
                  </span>
                ) : nextTimerStage ? (
                  <span className="text-[11px] font-mono text-zinc-400">
                    Next: {nextTimerStage.time} ({nextTimerStage.cum}g)
                  </span>
                ) : (
                  <span className="text-[11px] font-mono text-emerald-400">
                    Cup Yield ~{brewMath.beverageYield} ml
                  </span>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3 font-mono">
                <div className="scale-bezel border border-white/[0.1] rounded-2xl p-3.5 sm:p-4">
                  <span className="text-[10px] text-zinc-500 tracking-wider block">ADD WATER</span>
                  <span className="text-3xl sm:text-4xl font-bold text-zinc-100 leading-tight block mt-1">
                    {activeTimerStage.add > 0 ? `+${activeTimerStage.add}g` : 'Swirl'}
                  </span>
                </div>
                <div className="scale-bezel border border-white/[0.14] rounded-2xl p-3.5 sm:p-4">
                  <span className="text-[10px] text-zinc-400 tracking-wider block">SCALE TARGET</span>
                  <span className="text-4xl sm:text-5xl font-bold text-zinc-50 leading-tight block mt-0.5">
                    {activeTimerStage.cum}g
                  </span>
                </div>
              </div>

              <div>
                <h3 className="text-base sm:text-lg font-semibold text-zinc-50">
                  {activeTimerStage.label}
                </h3>
                <p className="text-xs sm:text-sm text-zinc-300 mt-1 leading-relaxed">
                  {activeTimerStage.action}
                </p>
              </div>

              <div className="w-full h-1.5 bg-[#070709] rounded-full overflow-hidden border border-white/[0.06]">
                <div
                  className="h-full bg-zinc-200 transition-all duration-300"
                  style={{ width: `${timerRunning || elapsedSec > 0 ? stageProgress : 0}%` }}
                />
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* FULL-WIDTH VERTICALLY STACKED POUR TIMELINE (NO ACCENT HIGHLIGHT) */}
      <div className="w-full space-y-2.5">
        <div className="flex items-center justify-between text-[11px] font-mono text-zinc-500 px-1">
          <span>POUR TIMELINE</span>
          <span>Tap step to jump</span>
        </div>
        <div className="flex flex-col gap-2.5">
          {timerSchedule.map((st, idx) => {
            const isDone = elapsedSec >= st.endSec && idx < activeTimerStageIdx;
            return (
              <button
                key={idx}
                type="button"
                onClick={() => onJumpToStep(idx, st.startSec)}
                className={`w-full text-left px-4 py-3.5 rounded-2xl flex items-center justify-between gap-4 active:scale-[0.99] transition-all ${
                  isDone
                    ? 'bg-[#111216]/50 border border-white/[0.05] opacity-55 hover:border-white/[0.14]'
                    : 'bg-[#111216]/80 border border-white/[0.06] hover:border-white/[0.14]'
                }`}
              >
                <div className="flex items-center gap-3.5 min-w-0 flex-1">
                  <span className="font-mono text-xs px-2.5 py-1 rounded-lg border shrink-0 bg-white/[0.05] border-transparent text-zinc-400">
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
                    {st.add > 0 ? `+${st.add}g` : 'Swirl'}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Solid Post-Brew Log CTA — Anchored at Bottom of Brew Tab */}
      <button
        type="button"
        onClick={onOpenPostBrewLog}
        className="w-full min-h-[76px] py-5 px-5 rounded-2xl bg-[#E86F3A] hover:bg-[#F47E4A] active:bg-[#C25222] active:scale-[0.98] text-[#070709] text-sm font-semibold transition-all flex items-center justify-center gap-2.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.28),0_8px_24px_rgba(232,111,58,0.28)]"
      >
        <NotebookPen className="w-4 h-4" />
        <span>Post-Brew Log</span>
      </button>
    </div>
  );
};
