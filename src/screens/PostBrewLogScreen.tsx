import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, Download, NotebookPen, RotateCcw, Trash2 } from 'lucide-react';
import type {
  AxleMode,
  BrewMath,
  BrewMethod,
  CompositeBean,
  ExtractionModel,
  PostBrewLogEntry,
  TasteDiagnosis,
} from '../types/coffee';
import { PostBrewLogCard, type PostBrewDraftPayload } from '../components/PostBrewLogCard';
import { getSCAFlavourStyle } from '../components/SCAFlavourSelector';
import { MASAI_RED_TEXT_STYLE, formatClicksUnit, toDisplayClicks } from '../utils/axleMode';
import { formatSeconds } from '../utils/extractionPhysics';

interface PostBrewLogScreenProps {
  axleMode: AxleMode;
  resetNonce?: number;
  elapsedSec: number;
  activeMethod: BrewMethod;
  compositeBean: CompositeBean;
  brewMath: BrewMath;
  model: ExtractionModel;
  entries: PostBrewLogEntry[];
  onApplyDialIn: (clicks: number, temp: number, summary: string) => void;
  onSaveLogEntry: (draft: PostBrewDraftPayload) => void;
  onLoadSetup: (entry: PostBrewLogEntry) => void;
  onDeleteEntry: (id: string) => void;
  onExportJson: () => void;
  onBackToTimer: () => void;
  backLabel: string;
}

const DIAGNOSIS_META: Record<TasteDiagnosis, { label: string; badgeClass: string }> = {
  balanced: {
    label: 'Sweet & Balanced',
    badgeClass: 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300',
  },
  under: {
    label: 'Sour / Thin',
    badgeClass: 'bg-sky-500/15 border-sky-500/40 text-sky-300',
  },
  over: {
    label: 'Bitter / Dry',
    badgeClass: 'bg-rose-500/15 border-rose-500/40 text-rose-300',
  },
};

function formatLogDate(timestamp: number): string {
  try {
    return new Intl.DateTimeFormat(undefined, {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(timestamp));
  } catch {
    return new Date(timestamp).toLocaleDateString();
  }
}

export const PostBrewLogScreen: React.FC<PostBrewLogScreenProps> = ({
  axleMode,
  resetNonce = 0,
  elapsedSec,
  activeMethod,
  compositeBean,
  brewMath,
  model,
  entries,
  onApplyDialIn,
  onSaveLogEntry,
  onLoadSetup,
  onDeleteEntry,
  onExportJson,
  onBackToTimer,
  backLabel,
}) => {
  return (
    <div className="space-y-6 pb-24">
      {/* Top Bar */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={onBackToTimer}
            aria-label={`Back to ${backLabel}`}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-300 hover:text-zinc-100 bg-[#111216]/80 border border-white/[0.08] hover:border-white/[0.16] px-3 py-1.5 rounded-xl shrink-0 active:scale-[0.97] transition-all whitespace-nowrap cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{backLabel}</span>
          </button>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-zinc-100 truncate">{activeMethod.name}</p>
            <p className="text-[11px] text-zinc-500 truncate">{compositeBean.title}</p>
          </div>
        </div>

        <span className="text-[11px] font-mono text-zinc-400 bg-[#111216]/80 border border-white/[0.06] px-2.5 py-1.5 rounded-xl whitespace-nowrap shrink-0">
          {brewMath.dose}g · 1:{brewMath.ratio.toFixed(1)} ·{' '}
          <span
            className={axleMode === 'redclix' ? 'font-semibold' : 'text-[#F4F4F6]'}
            style={axleMode === 'redclix' ? MASAI_RED_TEXT_STYLE : undefined}
          >
            {toDisplayClicks(model.activeClicks, axleMode)}
            {axleMode === 'redclix' ? ' Red Clix' : 'c'}
          </span>
        </span>
      </div>

      {/* Current Brew Log Capture & Smart Dial-In Card */}
      <PostBrewLogCard
        key={resetNonce}
        axleMode={axleMode}
        elapsedSec={elapsedSec}
        activeMethod={activeMethod}
        compositeBean={compositeBean}
        brewMath={brewMath}
        model={model}
        onApplyDialIn={onApplyDialIn}
        onSaveLogEntry={onSaveLogEntry}
      />

      {/* Saved Brew History Journal */}
      <section className="w-full max-w-2xl phone-land:max-w-5xl mx-auto space-y-3">
        <div className="flex items-center justify-between gap-3 px-1">
          <div className="flex items-center gap-2 min-w-0">
            <NotebookPen className="w-4 h-4 text-[#C86D44] shrink-0" />
            <h2 className="text-sm font-semibold text-zinc-100 truncate">Brew Journal</h2>
            <span className="text-[11px] font-mono text-zinc-500">
              ({entries.length})
            </span>
          </div>

          <button
            type="button"
            disabled={entries.length === 0}
            onClick={onExportJson}
            title="Export brew log as JSON"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-zinc-900 border border-zinc-800 hover:border-[#C86D44]/60 text-[11px] font-medium text-zinc-300 hover:text-zinc-100 disabled:opacity-35 active:scale-[0.97] transition-all whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5 text-[#C86D44]" />
            <span>Export JSON</span>
          </button>
        </div>

        {entries.length === 0 ? (
          <div className="rounded-3xl bg-zinc-900/50 border border-zinc-800 p-8 text-center space-y-2">
            <div className="w-11 h-11 rounded-2xl bg-[#09090B] border border-zinc-800 flex items-center justify-center mx-auto">
              <NotebookPen className="w-5 h-5 text-zinc-500" />
            </div>
            <p className="text-sm font-medium text-zinc-200">No saved brews yet</p>
            <p className="text-xs text-zinc-500 max-w-xs mx-auto leading-relaxed">
              Rate this cup above and tap Save to Post-Brew Log to build your calibration journal.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            <AnimatePresence initial={false}>
              {entries.map((entry) => {
                const diag = DIAGNOSIS_META[entry.diagnosis] ?? DIAGNOSIS_META.balanced;
                const delta = entry.actualDrawdownSec - entry.targetDrawdownSec;
                const deltaText =
                  delta === 0 ? 'on target' : delta > 0 ? `+${delta}s` : `${delta}s`;

                return (
                  <motion.article
                    key={entry.id}
                    layout
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6, scale: 0.98 }}
                    transition={{ type: 'spring', stiffness: 380, damping: 34 }}
                    className="rounded-2xl bg-zinc-900/60 border border-zinc-800 p-4 space-y-3"
                  >
                    {/* Bean Title + Timestamp */}
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h3 className="text-sm font-semibold text-zinc-100 leading-snug truncate">
                          {entry.beanTitle}
                        </h3>
                        <p className="text-[11px] text-zinc-400 truncate mt-0.5">
                          {entry.methodName} · {entry.roast}
                        </p>
                      </div>
                      <span className="text-[10px] font-mono text-zinc-500 whitespace-nowrap shrink-0">
                        {formatLogDate(entry.createdAt)}
                      </span>
                    </div>

                    {/* Recipe Telemetry Line */}
                    <div className="rounded-xl bg-[#09090B] border border-zinc-800/80 px-3 py-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 font-mono text-[11px]">
                      <span className="text-[#FF9466] font-semibold">
                        <span
                          style={axleMode === 'redclix' ? MASAI_RED_TEXT_STYLE : undefined}
                          className={axleMode === 'redclix' ? 'font-semibold' : undefined}
                        >
                          {toDisplayClicks(entry.clicks, axleMode)}{' '}
                          {formatClicksUnit(axleMode, toDisplayClicks(entry.clicks, axleMode))}
                        </span>{' '}
                        · {entry.temp}°C · 1:{entry.ratio.toFixed(1)} ·{' '}
                        {formatSeconds(entry.actualDrawdownSec)}
                      </span>
                      <span className="text-[10px] text-zinc-500">
                        {entry.predictedEY.toFixed(1)}% EY · {entry.predictedTDS.toFixed(2)}% TDS (
                        {deltaText})
                      </span>
                    </div>

                    {/* Color-Coded Taste Diagnosis + Tasting Tags */}
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-lg border text-[11px] font-semibold ${diag.badgeClass}`}
                      >
                        {diag.label}
                      </span>
                      {entry.tags.map((tag) => {
                        const { bgColor, textColor } = getSCAFlavourStyle(tag);
                        return (
                          <span
                            key={tag}
                            style={{ backgroundColor: bgColor, color: textColor }}
                            className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold"
                          >
                            {tag}
                          </span>
                        );
                      })}
                    </div>

                    {entry.notes && (
                      <p className="text-xs text-zinc-300 leading-relaxed">{entry.notes}</p>
                    )}

                    {/* Actions: Load Setup + Delete */}
                    <div className="pt-2 border-t border-zinc-800/80 flex items-center justify-between gap-2">
                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.97 }}
                        onClick={() => onLoadSetup(entry)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#E86F3A]/15 backdrop-blur-md border border-[#E86F3A]/80 shadow-[0_0_20px_rgba(232,111,58,0.22)] text-[#FF9466] text-xs font-semibold hover:bg-[#E86F3A]/25 transition-colors"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Load Setup</span>
                      </motion.button>

                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.97 }}
                        aria-label={`Delete log entry for ${entry.beanTitle}`}
                        onClick={() => onDeleteEntry(entry.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-500 hover:text-rose-400 hover:border-rose-500/40 text-xs transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Delete</span>
                      </motion.button>
                    </div>
                  </motion.article>
                );
              })}
            </AnimatePresence>
          </div>
        )}
      </section>
    </div>
  );
};
