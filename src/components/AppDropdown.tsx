import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, ChevronDown } from 'lucide-react';
import { triggerHaptic } from '../utils/audioAndWakeLock';

export interface AppDropdownOption {
  value: string;
  label: string;
  meta?: string;
}

export interface AppDropdownGroup {
  label: string;
  options: AppDropdownOption[];
}

interface AppDropdownProps {
  id?: string;
  ariaLabel: string;
  value: string;
  placeholder: string;
  options?: AppDropdownOption[];
  groups?: AppDropdownGroup[];
  onChange: (value: string) => void;
  className?: string;
}

export const AppDropdown: React.FC<AppDropdownProps> = ({
  id,
  ariaLabel,
  value,
  placeholder,
  options,
  groups,
  onChange,
  className = '',
}) => {
  const [open, setOpen] = useState(false);
  const [openUpward, setOpenUpward] = useState(false);
  const [highlightedIdx, setHighlightedIdx] = useState(-1);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);

  const flatOptions = useMemo<AppDropdownOption[]>(() => {
    if (groups && groups.length > 0) {
      return groups.flatMap((g) => g.options);
    }
    return options ?? [];
  }, [groups, options]);

  const selectedOption = useMemo(
    () => flatOptions.find((opt) => opt.value === value) ?? null,
    [flatOptions, value],
  );

  // Close on click outside or Escape
  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (e: PointerEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  // Scroll active item into view on open
  useEffect(() => {
    if (!open) return;
    const selectedIdx = flatOptions.findIndex((opt) => opt.value === value);
    setHighlightedIdx(selectedIdx >= 0 ? selectedIdx : -1);

    const frame = window.requestAnimationFrame(() => {
      const selectedEl = listRef.current?.querySelector<HTMLElement>('[data-selected="true"]');
      if (selectedEl) {
        selectedEl.scrollIntoView({ block: 'nearest' });
      }
    });
    return () => window.cancelAnimationFrame(frame);
  }, [open, flatOptions, value]);

  const toggleOpen = () => {
    triggerHaptic('toggle');
    if (!open && triggerRef.current) {
      const rect = triggerRef.current.getBoundingClientRect();
      // Reserve bottom dock height (~96px) so menu flips upward cleanly near bottom of screen
      const spaceBelow = window.innerHeight - rect.bottom - 96;
      const spaceAbove = rect.top - 72;
      setOpenUpward(spaceBelow < 240 && spaceAbove > spaceBelow);
    }
    setOpen((prev) => !prev);
  };

  const handleSelect = (nextValue: string) => {
    triggerHaptic('tick');
    onChange(nextValue);
    setOpen(false);
    triggerRef.current?.focus();
  };

  const handleTriggerKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!open) {
        toggleOpen();
      } else {
        setHighlightedIdx((prev) => Math.min(flatOptions.length - 1, prev + 1));
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (!open) {
        toggleOpen();
      } else {
        setHighlightedIdx((prev) => Math.max(0, prev - 1));
      }
    } else if (e.key === 'Enter' || e.key === ' ') {
      if (open && highlightedIdx >= 0 && flatOptions[highlightedIdx]) {
        e.preventDefault();
        handleSelect(flatOptions[highlightedIdx].value);
      }
    }
  };

  const renderOptionRow = (opt: AppDropdownOption, itemIdx: number) => {
    const isSelected = opt.value === value;
    const isHighlighted = itemIdx === highlightedIdx;
    const isTerracottaActive = isSelected || isHighlighted;

    return (
      <button
        key={opt.value}
        type="button"
        role="option"
        aria-selected={isSelected}
        data-selected={isSelected ? 'true' : 'false'}
        onMouseEnter={() => setHighlightedIdx(itemIdx)}
        onMouseLeave={() => setHighlightedIdx(-1)}
        onClick={() => handleSelect(opt.value)}
        className={`w-full px-3.5 py-2.5 text-left text-xs sm:text-[13px] flex items-center justify-between gap-3 transition-all border-l-2 ${
          isTerracottaActive
            ? 'bg-[#E86F3A]/20 backdrop-blur-md border-[#E86F3A] text-[#FF9466] font-semibold'
            : 'text-zinc-200 border-transparent hover:bg-[#E86F3A]/20 hover:backdrop-blur-md hover:border-[#E86F3A] hover:text-[#FF9466] hover:font-semibold'
        }`}
      >
        <div className="min-w-0 flex-1 flex items-center justify-between gap-2">
          <span className="truncate">{opt.label}</span>
          {opt.meta && (
            <span
              className={`text-[10px] font-mono shrink-0 ${
                isTerracottaActive ? 'text-[#FF9466]/85' : 'text-zinc-500'
              }`}
            >
              {opt.meta}
            </span>
          )}
        </div>
        {isSelected && <Check className="w-3.5 h-3.5 text-[#E86F3A] shrink-0" />}
      </button>
    );
  };

  let runningIdx = 0;

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        role="combobox"
        aria-label={ariaLabel}
        aria-expanded={open}
        aria-haspopup="listbox"
        onClick={toggleOpen}
        onKeyDown={handleTriggerKeyDown}
        className={`w-full bg-[#111216] border rounded-xl px-3.5 py-3 text-left flex items-center justify-between gap-2.5 transition-all active:scale-[0.99] focus-visible:outline-none focus-visible:border-[#E86F3A] ${
          open
            ? 'border-[#E86F3A]/70 shadow-[0_0_22px_rgba(232,111,58,0.16)]'
            : selectedOption
            ? 'border-white/15 hover:border-white/25'
            : 'border-white/10 hover:border-white/20'
        }`}
      >
        <div className="min-w-0 flex-1 flex items-center justify-between gap-2">
          <span
            className={`text-sm font-medium truncate ${
              selectedOption ? 'text-zinc-100' : 'text-zinc-500'
            }`}
          >
            {selectedOption ? selectedOption.label : placeholder}
          </span>
          {selectedOption?.meta && (
            <span className="text-[11px] font-mono text-zinc-500 shrink-0 hidden sm:inline">
              {selectedOption.meta}
            </span>
          )}
        </div>

        <ChevronDown
          className={`w-4 h-4 text-[#E86F3A] shrink-0 transition-transform duration-200 ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            key="dropdown-panel"
            role="listbox"
            aria-label={ariaLabel}
            initial={{ opacity: 0, y: openUpward ? 6 : -6, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: openUpward ? 4 : -4, scale: 0.985 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            className={`absolute left-0 right-0 z-50 bg-[#121316]/85 backdrop-blur-xl border border-[#E86F3A]/30 rounded-xl overflow-hidden shadow-[0_16px_40px_rgba(0,0,0,0.75)] ${
              openUpward ? 'bottom-full mb-2' : 'top-full mt-2'
            }`}
          >
            <div ref={listRef} className="max-h-72 overflow-y-auto dropdown-scroll py-1.5">
              {groups && groups.length > 0
                ? groups.map((group) => (
                    <div key={group.label} className="pb-1 last:pb-0">
                      <div className="sticky top-0 z-10 px-3.5 pt-2 pb-1 text-[10px] font-mono uppercase tracking-[0.12em] text-zinc-500 bg-[#121316]/90 backdrop-blur-xl">
                        {group.label}
                      </div>
                      {group.options.map((opt) => renderOptionRow(opt, runningIdx++))}
                    </div>
                  ))
                : flatOptions.map((opt, idx) => renderOptionRow(opt, idx))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
