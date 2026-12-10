import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, Clock, NotebookPen, SlidersHorizontal, Sparkles } from 'lucide-react';
import type {
  AxleMode,
  BrewMath,
  BrewMethod,
  CompositeBean,
  ExtractionModel,
  TasteDiagnosis,
} from '../types/coffee';
import { MASAI_RED_TEXT_STYLE, formatClicksUnit, toDisplayClicks } from '../utils/axleMode';
import { formatSeconds } from '../utils/extractionPhysics';
import { SCAFlavourSelector } from './SCAFlavourSelector';

export interface PostBrewDraftPayload {
  actualDrawdownSec: number;
  diagnosis: TasteDiagnosis;
  tags: string[];
  notes: string;
}

interface PostBrewLogCardProps {
  axleMode: AxleMode;
  elapsedSec: number;
  activeMethod: BrewMethod;
  compositeBean: CompositeBean;
  brewMath: BrewMath;
  model: ExtractionModel;
  onApplyDialIn: (clicks: number, temp: number, summary: string) => void;
  onSaveLogEntry: (draft: PostBrewDraftPayload) => void;
}

interface DialInSuggestion {
  clickDelta: number;
  tempDelta: number;
  nextClicks: number;
  nextTemp: number;
  headline: string;
  reason: string;
  canApply: boolean;
}

const DIAGNOSIS_OPTIONS: Array<{
  id: TasteDiagnosis;
  title: string;
  subtitle: string;
  activeClass: string;
}> = [
  {
    id: 'under',
    title: 'Sour / Thin',
    subtitle: 'Under-extracted',
    activeClass:
      'bg-sky-500/15 backdrop-blur-md border-sky-400/80 shadow-[0_0_20px_rgba(56,189,248,0.2)] text-sky-300',
  },
  {
    id: 'balanced',
    title: 'Sweet & Balanced',
    subtitle: 'Dialled in',
    activeClass:
      'bg-emerald-500/15 backdrop-blur-md border-emerald-400/80 shadow-[0_0_20px_rgba(52,211,153,0.2)] text-emerald-300',
  },
  {
    id: 'over',
    title: 'Bitter / Dry',
    subtitle: 'Over-extracted',
    activeClass:
      'bg-rose-500/15 backdrop-blur-md border-rose-400/80 shadow-[0_0_20px_rgba(251,113,133,0.2)] text-rose-300',
  },
];

export const PostBrewLogCard: React.FC<PostBrewLogCardProps> = ({
  axleMode,
  elapsedSec,
  model,
  onApplyDialIn,
  onSaveLogEntry,
}) => {
  const [capturedDrawdownSec, setCapturedDrawdownSec] = useState<number | null>(null);
  const [diagnosis, setDiagnosis] = useState<TasteDiagnosis | null>(null);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [notes, setNotes] = useState('');
  const [justSaved, setJustSaved] = useState(false);

  const effectiveDrawdownSec = capturedDrawdownSec ?? elapsedSec;
  const drawdownDeltaSec = effectiveDrawdownSec - model.activeDrawdownSec;
  const formattedDelta =
    drawdownDeltaSec === 0
      ? 'On target'
      : drawdownDeltaSec > 0
      ? `+${drawdownDeltaSec}s`
      : `${drawdownDeltaSec}s`;

  // Smart "Dial-In Next Cup" suggestion engine based on taste diagnosis & drawdown delta
  const suggestion = useMemo<DialInSuggestion | null>(() => {
    const fastDrawdown = capturedDrawdownSec !== null && drawdownDeltaSec <= -15;
    const slowDrawdown = capturedDrawdownSec !== null && drawdownDeltaSec >= 15;

    if (!diagnosis && !fastDrawdown && !slowDrawdown) {
      return null;
    }

    let clickDelta = 0;
    let tempDelta = 0;
    let reason = '';

    if (diagnosis === 'under') {
      if (slowDrawdown) {
        // Long drawdown yet sour signals fines migration / channeling
        clickDelta = 1;
        tempDelta = 2;
        reason = 'Sour cup with slow drawdown suggests channeling—open grind slightly and raise thermal energy.';
      } else {
        clickDelta = -2;
        tempDelta = 2;
        reason = fastDrawdown
          ? `Cup tastes under-extracted and ran ${Math.abs(drawdownDeltaSec)}s fast.`
          : 'Cup tastes under-extracted—increase extraction yield on your next pour.';
      }
    } else if (diagnosis === 'over') {
      if (fastDrawdown) {
        clickDelta = 1;
        tempDelta = -2;
        reason = 'Bitter finish despite fast flow—drop kettle temperature and open grind slightly.';
      } else {
        clickDelta = 2;
        tempDelta = -2;
        reason = slowDrawdown
          ? `Cup tastes over-extracted and ran ${drawdownDeltaSec}s slow.`
          : 'Cup tastes over-extracted—coarsen grind and lower temperature to restore sweetness.';
      }
    } else if (diagnosis === 'balanced') {
      if (fastDrawdown) {
        clickDelta = -1;
        tempDelta = 1;
        reason = `Balanced cup, though drawdown finished ${Math.abs(drawdownDeltaSec)}s ahead of target.`;
      } else if (slowDrawdown) {
        clickDelta = 1;
        tempDelta = -1;
        reason = `Balanced cup, though drawdown finished ${drawdownDeltaSec}s slower than target.`;
      } else {
        return {
          clickDelta: 0,
          tempDelta: 0,
          nextClicks: model.activeClicks,
          nextTemp: model.activeTemp,
          headline: 'Dialled in — keep current C40 clicks & kettle temp',
          reason: 'Extraction balance and drawdown time are right in your target window.',
          canApply: false,
        };
      }
    } else if (fastDrawdown) {
      clickDelta = -2;
      tempDelta = 2;
      reason = `Captured drawdown was ${Math.abs(drawdownDeltaSec)}s faster than target ${model.formattedDrawdown}.`;
    } else if (slowDrawdown) {
      clickDelta = 2;
      tempDelta = -2;
      reason = `Captured drawdown was ${drawdownDeltaSec}s slower than target ${model.formattedDrawdown}.`;
    }

    const nextClicks = Math.max(15, Math.min(35, model.activeClicks + clickDelta));
    const nextTemp = Math.max(82, Math.min(100, model.activeTemp + tempDelta));
    const appliedClickDelta = nextClicks - model.activeClicks;
    const appliedTempDelta = nextTemp - model.activeTemp;

    const parts: string[] = [];
    if (appliedClickDelta !== 0) {
      const displayDelta = axleMode === 'redclix' ? Math.round(appliedClickDelta * 2) : appliedClickDelta;
      parts.push(
        `${displayDelta > 0 ? `+${displayDelta}` : displayDelta} C40 ${formatClicksUnit(
          axleMode,
          Math.abs(displayDelta),
        )} (${appliedClickDelta < 0 ? 'finer' : 'coarser'})`,
      );
    }
    if (appliedTempDelta !== 0) {
      parts.push(
        `${appliedTempDelta > 0 ? `+${appliedTempDelta}` : appliedTempDelta}°C kettle temp`,
      );
    }

    return {
      clickDelta: appliedClickDelta,
      tempDelta: appliedTempDelta,
      nextClicks,
      nextTemp,
      headline:
        parts.length > 0
          ? `Suggest ${parts.join(' & ')}`
          : 'Parameters already at safe range limits',
      reason,
      canApply: parts.length > 0,
    };
  }, [axleMode, diagnosis, capturedDrawdownSec, drawdownDeltaSec, model.activeClicks, model.activeTemp, model.formattedDrawdown]);

  const handleSave = () => {
    const finalDiagnosis: TasteDiagnosis = diagnosis ?? 'balanced';
    onSaveLogEntry({
      actualDrawdownSec: effectiveDrawdownSec,
      diagnosis: finalDiagnosis,
      tags: selectedTags,
      notes: notes.trim(),
    });
    setJustSaved(true);
    window.setTimeout(() => setJustSaved(false), 2200);
  };

  return (
    <motion.section
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
      className="w-full max-w-2xl phone-land:max-w-5xl mx-auto rounded-3xl bg-zinc-900/60 backdrop-blur-md border border-zinc-800 p-4 sm:p-5 space-y-4 shadow-[0_14px_36px_rgba(0,0,0,0.5)]"
    >
      {/* Card Header with Minimalist Notebook Icon */}
      <div className="flex items-center justify-between gap-3 pb-3 border-b border-zinc-800/90">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-[#09090B] border border-zinc-800 flex items-center justify-center shrink-0">
            <NotebookPen className="w-4 h-4 text-[#C86D44]" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-zinc-100 leading-tight">Post-Brew Log</h3>
            <p className="text-[11px] text-zinc-400">
              Capture drawdown, taste balance, and next-cup calibration
            </p>
          </div>
        </div>
        <span className="text-[10px] font-mono text-zinc-400 shrink-0">
          <span
            className={axleMode === 'redclix' ? 'font-semibold' : 'text-[#F4F4F6]'}
            style={axleMode === 'redclix' ? MASAI_RED_TEXT_STYLE : undefined}
          >
            {toDisplayClicks(model.activeClicks, axleMode)}
            {axleMode === 'redclix' ? ' Red Clix' : 'c'}
          </span>{' '}
          · {model.activeTemp}°C
        </span>
      </div>

      {/* Actual Drawdown Time Capture Row */}
      <div className="rounded-2xl bg-[#09090B]/90 border border-zinc-800/90 px-3.5 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <Clock className="w-4 h-4 text-[#C86D44] shrink-0" />
          <div className="font-mono">
            <span className="text-[10px] tracking-wider text-zinc-500 block uppercase">
              {capturedDrawdownSec !== null ? 'Captured Drawdown' : 'Live Drawdown'}
            </span>
            <div className="flex items-baseline gap-2 mt-0.5 flex-wrap">
              <span className="text-lg font-bold text-zinc-100">
                {formatSeconds(effectiveDrawdownSec)}
              </span>
              <span className="text-[11px] text-zinc-500">
                target {model.formattedDrawdown}
              </span>
              <span
                className={`text-[11px] font-semibold ${
                  Math.abs(drawdownDeltaSec) <= 10
                    ? 'text-emerald-400'
                    : drawdownDeltaSec > 0
                    ? 'text-amber-400'
                    : 'text-sky-400'
                }`}
              >
                {formattedDelta}
              </span>
            </div>
          </div>
        </div>

        <motion.button
          type="button"
          whileTap={{ scale: 0.97 }}
          onClick={() => setCapturedDrawdownSec(elapsedSec)}
          className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap border ${
            capturedDrawdownSec !== null
              ? 'bg-[#E86F3A]/15 backdrop-blur-md border-[#E86F3A]/80 shadow-[0_0_20px_rgba(232,111,58,0.22)] text-[#FF9466]'
              : 'bg-[#C86D44]/20 border-[#C86D44]/70 text-[#FF9466] hover:bg-[#C86D44]/30'
          }`}
        >
          {capturedDrawdownSec !== null ? 'Recapture Time' : 'Capture Time'}
        </motion.button>
      </div>

      {/* Cup Balance Diagnosis (3 Tactile Pills) */}
      <div className="space-y-2">
        <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-400 block">
          Cup Balance Diagnosis
        </span>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          {DIAGNOSIS_OPTIONS.map((opt) => {
            const isSelected = diagnosis === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => setDiagnosis(opt.id)}
                className={`rounded-xl px-3 py-2.5 text-left transition-all active:scale-[0.98] border ${
                  isSelected
                    ? opt.activeClass
                    : 'bg-[#111216]/80 border-white/[0.06] hover:border-white/[0.14] text-zinc-200'
                }`}
              >
                <div className="text-xs font-semibold leading-snug">{opt.title}</div>
                <div
                  className={`text-[10px] mt-0.5 ${
                    isSelected ? 'opacity-85' : 'text-zinc-500'
                  }`}
                >
                  {opt.subtitle}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Progressive SCA Flavour Wheel Selector (Zero Screen Clutter) */}
      <SCAFlavourSelector
        selectedNotes={selectedTags}
        onChangeNotes={setSelectedTags}
        notesText={notes}
        onChangeNotesText={setNotes}
      />

      {/* Smart "Dial-In Next Cup" Suggestion Banner */}
      <AnimatePresence initial={false}>
        {suggestion && (
          <motion.div
            key="dial-in-suggestion"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="overflow-hidden"
          >
            <div className="rounded-2xl bg-[#C86D44]/12 border border-[#C86D44]/50 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1 min-w-0">
                <div className="flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-wider text-[#FF9466]">
                  <Sparkles className="w-3.5 h-3.5 shrink-0" />
                  <span>Dial-In Next Cup</span>
                </div>
                <p className="text-xs font-semibold text-zinc-100 leading-snug">
                  {suggestion.headline}
                </p>
                <p className="text-[11px] text-zinc-400 leading-relaxed">{suggestion.reason}</p>
                {suggestion.canApply && (
                  <p className="text-[10px] font-mono text-[#FF9466]/90">
                    Target:{' '}
                    <span
                      style={axleMode === 'redclix' ? MASAI_RED_TEXT_STYLE : undefined}
                      className={axleMode === 'redclix' ? 'font-semibold' : undefined}
                    >
                      {toDisplayClicks(model.activeClicks, axleMode)}
                      {axleMode === 'redclix' ? ' Red Clix' : 'c'} →{' '}
                      {toDisplayClicks(suggestion.nextClicks, axleMode)}
                      {axleMode === 'redclix' ? ' Red Clix' : 'c'}
                    </span>{' '}
                    · {model.activeTemp}°C → {suggestion.nextTemp}°C
                  </p>
                )}
              </div>

              {suggestion.canApply && (
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.97 }}
                  onClick={() =>
                    onApplyDialIn(suggestion.nextClicks, suggestion.nextTemp, suggestion.headline)
                  }
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#E86F3A]/15 backdrop-blur-md border border-[#E86F3A]/80 shadow-[0_0_20px_rgba(232,111,58,0.22)] text-[#FF9466] text-xs font-semibold hover:bg-[#E86F3A]/25 transition-colors whitespace-nowrap shrink-0"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  <span>Apply to Lab</span>
                </motion.button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Save to Post-Brew Log CTA */}
      <motion.button
        type="button"
        whileTap={{ scale: 0.97 }}
        onClick={handleSave}
        className="w-full py-3 px-4 rounded-2xl bg-[#C86D44] hover:bg-[#E86F3A] text-[#09090B] font-semibold text-xs sm:text-sm transition-colors flex items-center justify-center gap-2 shadow-[0_6px_22px_rgba(200,109,68,0.3)]"
      >
        {justSaved ? (
          <>
            <Check className="w-4 h-4" />
            <span>Saved to Post-Brew Log</span>
          </>
        ) : (
          <>
            <NotebookPen className="w-4 h-4" />
            <span>Save to Post-Brew Log</span>
          </>
        )}
      </motion.button>
    </motion.section>
  );
};
