import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Check } from 'lucide-react';
import {
  CUSTOM_VARIETY_ID,
  MAX_SINGLE_ORIGIN_VARIETALS,
  MIXED_VARIETALS_ID,
  VARIETIES,
} from '../data/coffeeAtlas';

interface VarietalPickerSheetProps {
  isOpen: boolean;
  selectedIds: string[];
  customVarietyName: string;
  onCancel: () => void;
  onConfirm: (nextIds: string[], nextCustomName: string) => void;
}

function triggerTapHaptic(ms = 10): void {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(ms);
    }
  } catch {
    // Ignore unsupported vibration environments
  }
}

export const VarietalPickerSheet: React.FC<VarietalPickerSheetProps> = ({
  isOpen,
  selectedIds,
  customVarietyName,
  onCancel,
  onConfirm,
}) => {
  const [draftIds, setDraftIds] = useState<string[]>(selectedIds);
  const [draftCustomName, setDraftCustomName] = useState(customVarietyName);
  const [limitNudge, setLimitNudge] = useState(false);

  const nudgeTimerRef = useRef<number | null>(null);
  const customInputRef = useRef<HTMLInputElement | null>(null);

  const standardVarieties = useMemo(
    () => VARIETIES.filter((v) => v.id !== MIXED_VARIETALS_ID && v.id !== CUSTOM_VARIETY_ID),
    [],
  );
  const mixedVariety = useMemo(
    () => VARIETIES.find((v) => v.id === MIXED_VARIETALS_ID)!,
    [],
  );
  const customVariety = useMemo(
    () => VARIETIES.find((v) => v.id === CUSTOM_VARIETY_ID)!,
    [],
  );

  // Sync temporary draft state whenever the sheet opens
  useEffect(() => {
    if (!isOpen) return;
    setDraftIds(selectedIds);
    setDraftCustomName(customVarietyName);
    setLimitNudge(false);
  }, [isOpen, selectedIds, customVarietyName]);

  // Lock background scroll and bind Escape to Cancel while sheet is open
  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onCancel();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('keydown', handleKeyDown);
      if (nudgeTimerRef.current !== null) {
        window.clearTimeout(nudgeTimerRef.current);
      }
    };
  }, [isOpen, onCancel]);

  const isMixedSelected = draftIds.includes(MIXED_VARIETALS_ID);
  const isCustomSelected = draftIds.includes(CUSTOM_VARIETY_ID);
  const isSpecialSelected = isMixedSelected || isCustomSelected;
  const standardSelectedCount = isSpecialSelected ? 0 : draftIds.length;
  const atStandardLimit = standardSelectedCount >= MAX_SINGLE_ORIGIN_VARIETALS;
  const hasAnySelection = draftIds.length > 0;

  const triggerLimitNudge = () => {
    triggerTapHaptic(18);
    setLimitNudge(true);
    if (nudgeTimerRef.current !== null) {
      window.clearTimeout(nudgeTimerRef.current);
    }
    nudgeTimerRef.current = window.setTimeout(() => {
      setLimitNudge(false);
    }, 360);
  };

  const handleToggleStandard = (id: string) => {
    setDraftIds((prev) => {
      // Tapping any standard varietal automatically clears Mixed Varietals or Custom
      const cleaned = prev.filter((item) => item !== MIXED_VARIETALS_ID && item !== CUSTOM_VARIETY_ID);
      if (cleaned.includes(id)) {
        triggerTapHaptic(8);
        return cleaned.filter((item) => item !== id);
      }
      if (cleaned.length >= MAX_SINGLE_ORIGIN_VARIETALS) {
        triggerLimitNudge();
        return cleaned;
      }
      triggerTapHaptic(10);
      return [...cleaned, id];
    });
  };

  const handleToggleSpecial = (specialId: string) => {
    triggerTapHaptic(10);
    setDraftIds((prev) => {
      if (prev.length === 1 && prev[0] === specialId) {
        return [];
      }
      return [specialId];
    });

    if (specialId === CUSTOM_VARIETY_ID) {
      window.requestAnimationFrame(() => {
        customInputRef.current?.focus();
      });
    }
  };

  const handleClear = () => {
    triggerTapHaptic(8);
    setDraftIds([]);
    setDraftCustomName('');
  };

  const handleConfirm = () => {
    triggerTapHaptic(12);
    onConfirm(draftIds, draftIds.includes(CUSTOM_VARIETY_ID) ? draftCustomName : '');
  };

  const counterLabel = isMixedSelected
    ? 'Field Blend'
    : isCustomSelected
    ? 'Custom'
    : `${standardSelectedCount} / ${MAX_SINGLE_ORIGIN_VARIETALS} selected`;

  const sheetContent = (
    <AnimatePresence>
      {isOpen && (
        <div
          data-no-pull-reset
          role="dialog"
          aria-modal="true"
          aria-labelledby="varietal-picker-title"
          className="fixed inset-0 z-[70] flex items-end justify-center"
        >
          {/* Subtle Blurred Backdrop */}
          <motion.div
            key="varietal-sheet-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={onCancel}
            className="absolute inset-0 bg-black/75 backdrop-blur-md"
          />

          {/* Almost Full-Screen Dark-Slate Modal Sheet (~90vh portrait, ~94vh wide landscape) */}
          <motion.div
            key="varietal-sheet-panel"
            initial={{ y: '100%', opacity: 0.92 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: '100%', opacity: 0.92 }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 w-full max-w-2xl phone-land:max-w-5xl h-[90dvh] max-h-[90dvh] phone-land:h-[94dvh] phone-land:max-h-[94dvh] bg-[#111216]/96 backdrop-blur-2xl border-t border-x border-white/[0.09] rounded-t-3xl shadow-[0_-20px_60px_rgba(0,0,0,0.85)] flex flex-col overflow-hidden"
          >
            {/* Subtle Sheet Handle */}
            <div className="shrink-0 pt-2.5 pb-1 phone-land:pt-2 phone-land:pb-0.5 flex justify-center">
              <div className="w-10 h-1 rounded-full bg-white/15" aria-hidden="true" />
            </div>

            {/* Sheet Header */}
            <div className="shrink-0 px-4 sm:px-6 landscape-shell-container pt-2 pb-3.5 phone-land:pt-1 phone-land:pb-2.5 flex items-center justify-between gap-3">
              <div className="min-w-0 flex items-center gap-2.5">
                <h2
                  id="varietal-picker-title"
                  className="text-base sm:text-lg phone-land:text-base font-semibold tracking-tight text-[#F5F2EE] whitespace-nowrap"
                >
                  Select Varietal(s)
                </h2>

                {/* Live Counter Pill */}
                <motion.span
                  animate={limitNudge ? { x: [0, -3, 3, -2, 2, 0] } : { x: 0 }}
                  transition={{ duration: 0.28 }}
                  className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-mono tabular-nums font-medium border transition-colors whitespace-nowrap ${
                    hasAnySelection
                      ? 'bg-[#E86F3A]/15 border-[#D96B27]/85 text-[#FF9466]'
                      : 'bg-[#16171C] border-[#26262C] text-zinc-400'
                  }`}
                >
                  {counterLabel}
                </motion.span>
              </div>

              {/* Quick Clear Link (visible when 1+ items active) */}
              <div className="shrink-0 min-w-[44px] flex justify-end">
                {hasAnySelection && (
                  <button
                    type="button"
                    onClick={handleClear}
                    className="px-2 py-1.5 text-xs font-medium text-[#FF9466] hover:text-[#E86F3A] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>

            {/* Uniform Line-Free Grid Body (2-col portrait → 3-col landscape → 4-col wider landscape) */}
            <div className="flex-1 overflow-y-auto px-4 sm:px-6 landscape-shell-container pt-1 pb-6 phone-land:pb-4 dropdown-scroll">
              <div className="grid grid-cols-2 phone-land:grid-cols-3 phone-land-wide:grid-cols-4 gap-[10px]">
                {standardVarieties.map((v) => {
                  const isSelected = draftIds.includes(v.id);
                  const isMutedByLimit = atStandardLimit && !isSelected;

                  return (
                    <button
                      key={v.id}
                      type="button"
                      role="checkbox"
                      aria-checked={isSelected}
                      onClick={() => handleToggleStandard(v.id)}
                      className={`w-full h-[52px] min-h-[52px] phone-land:h-[46px] phone-land:min-h-[46px] px-3.5 rounded-2xl border flex items-center justify-between gap-2 text-left transition-all duration-150 active:scale-[0.985] cursor-pointer select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E86F3A]/70 ${
                        isSelected
                          ? 'bg-[#E86F3A]/15 border-[#D96B27]/90 text-[#FF9466] shadow-[0_0_18px_rgba(217,107,39,0.22)]'
                          : isMutedByLimit
                          ? 'bg-[#141519] border-[#222228] text-zinc-500 hover:border-[#2C2D35]'
                          : 'bg-[#16171C] border-[#26262C] text-zinc-200 hover:border-white/20 hover:bg-[#1B1D24]'
                      }`}
                    >
                      <span className="text-xs sm:text-[13px] font-medium leading-snug line-clamp-2 flex-1">
                        {v.name}
                      </span>
                      <span
                        aria-hidden="true"
                        className={`w-5 h-5 rounded-full shrink-0 flex items-center justify-center transition-all duration-150 ${
                          isSelected
                            ? 'bg-[#E86F3A]/20 text-[#E86F3A] opacity-100 scale-100'
                            : 'opacity-0 scale-75'
                        }`}
                      >
                        <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                      </span>
                    </button>
                  );
                })}

                {/* Full-Width Special Option 1: Mixed Varietals / Field Blend */}
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={isMixedSelected}
                  onClick={() => handleToggleSpecial(MIXED_VARIETALS_ID)}
                  className={`col-span-full w-full h-[52px] min-h-[52px] phone-land:h-[46px] phone-land:min-h-[46px] px-3.5 rounded-2xl border flex items-center justify-between gap-2 text-left transition-all duration-150 active:scale-[0.99] cursor-pointer select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E86F3A]/70 ${
                    isMixedSelected
                      ? 'bg-[#E86F3A]/15 border-[#D96B27]/90 text-[#FF9466] shadow-[0_0_18px_rgba(217,107,39,0.22)]'
                      : 'bg-[#16171C] border-[#26262C] text-zinc-200 hover:border-white/20 hover:bg-[#1B1D24]'
                  }`}
                >
                  <span className="text-xs sm:text-[13px] font-medium leading-snug line-clamp-2 flex-1">
                    {mixedVariety.name}
                  </span>
                  <span
                    aria-hidden="true"
                    className={`w-5 h-5 rounded-full shrink-0 flex items-center justify-center transition-all duration-150 ${
                      isMixedSelected
                        ? 'bg-[#E86F3A]/20 text-[#E86F3A] opacity-100 scale-100'
                        : 'opacity-0 scale-75'
                    }`}
                  >
                    <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                  </span>
                </button>

                {/* Full-Width Special Option 2: Custom / Other Cultivar */}
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={isCustomSelected}
                  onClick={() => handleToggleSpecial(CUSTOM_VARIETY_ID)}
                  className={`col-span-full w-full h-[52px] min-h-[52px] phone-land:h-[46px] phone-land:min-h-[46px] px-3.5 rounded-2xl border flex items-center justify-between gap-2 text-left transition-all duration-150 active:scale-[0.99] cursor-pointer select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E86F3A]/70 ${
                    isCustomSelected
                      ? 'bg-[#E86F3A]/15 border-[#D96B27]/90 text-[#FF9466] shadow-[0_0_18px_rgba(217,107,39,0.22)]'
                      : 'bg-[#16171C] border-[#26262C] text-zinc-200 hover:border-white/20 hover:bg-[#1B1D24]'
                  }`}
                >
                  <span className="text-xs sm:text-[13px] font-medium leading-snug line-clamp-2 flex-1">
                    {customVariety.name}
                  </span>
                  <span
                    aria-hidden="true"
                    className={`w-5 h-5 rounded-full shrink-0 flex items-center justify-center transition-all duration-150 ${
                      isCustomSelected
                        ? 'bg-[#E86F3A]/20 text-[#E86F3A] opacity-100 scale-100'
                        : 'opacity-0 scale-75'
                    }`}
                  >
                    <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                  </span>
                </button>

                {/* Inline Custom Cultivar Text Field when Custom / Other Cultivar is active */}
                {isCustomSelected && (
                  <div className="col-span-full pt-0.5">
                    <input
                      ref={customInputRef}
                      type="text"
                      placeholder="Enter custom cultivar name..."
                      value={draftCustomName}
                      onChange={(e) => setDraftCustomName(e.target.value)}
                      className="w-full h-[48px] bg-[#0B0C0F] border border-[#D96B27]/60 rounded-2xl px-4 text-xs sm:text-[13px] text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-[#E86F3A]"
                    />
                  </div>
                )}
              </div>
            </div>

            {/* Sticky Bottom Action Bar (Line-Free, Cancel & Okay in Unified Terracotta Accent) */}
            <div className="shrink-0 px-4 sm:px-6 landscape-shell-container pt-3 phone-land:pt-2 pb-[max(16px,env(safe-area-inset-bottom))] phone-land:pb-[max(12px,env(safe-area-inset-bottom))] bg-gradient-to-t from-[#0D0E12] via-[#111216]/98 to-transparent">
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={onCancel}
                  className="h-12 phone-land:h-11 rounded-2xl border border-[#D96B27]/90 bg-transparent text-[#FF9466] text-sm font-semibold hover:bg-[#E86F3A]/10 active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirm}
                  className="h-12 phone-land:h-11 rounded-2xl bg-[#E86F3A] text-[#070709] text-sm font-semibold hover:bg-[#F47E4A] active:bg-[#C25222] active:scale-[0.98] shadow-[inset_0_1px_0_rgba(255,255,255,0.28),0_8px_24px_rgba(232,111,58,0.34)] transition-all cursor-pointer whitespace-nowrap"
                >
                  Okay
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );

  if (typeof document !== 'undefined') {
    return createPortal(sheetContent, document.body);
  }
  return sheetContent;
};
