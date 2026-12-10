import React, { useCallback, useRef, useState } from 'react';
import { motion } from 'framer-motion';

interface RoastSpectrumStop {
  id: string;
  label: string;
  color: string;
}

const ROAST_STOPS: RoastSpectrumStop[] = [
  { id: 'light', label: 'Light', color: '#C88A4B' },
  { id: 'light_medium', label: 'Light-Medium', color: '#9E6234' },
  { id: 'medium', label: 'Medium', color: '#734222' },
  { id: 'medium_dark', label: 'Medium-Dark', color: '#4A2816' },
  { id: 'dark', label: 'Dark', color: '#2A170E' },
];

function triggerDetentHaptic(): void {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(8);
    }
  } catch {
    // Ignore unsupported vibration environments
  }
}

interface RoastSpectrumSelectorProps {
  roastId: string;
  onChangeRoast: (id: string) => void;
}

export const RoastSpectrumSelector: React.FC<RoastSpectrumSelectorProps> = ({
  roastId,
  onChangeRoast,
}) => {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const lastStepIdxRef = useRef<number>(-1);
  const [dragging, setDragging] = useState(false);

  const selectedIdx = ROAST_STOPS.findIndex((stop) => stop.id === roastId);
  const activeStop = selectedIdx >= 0 ? ROAST_STOPS[selectedIdx] : null;
  const thumbPct = selectedIdx >= 0 ? (selectedIdx / (ROAST_STOPS.length - 1)) * 100 : 0;

  const commitIndex = useCallback(
    (idx: number) => {
      const clamped = Math.max(0, Math.min(ROAST_STOPS.length - 1, idx));
      const nextStop = ROAST_STOPS[clamped];
      if (!nextStop) return;
      if (nextStop.id !== roastId || lastStepIdxRef.current !== clamped) {
        if (nextStop.id !== roastId) {
          triggerDetentHaptic();
          onChangeRoast(nextStop.id);
        }
        lastStepIdxRef.current = clamped;
      }
    },
    [roastId, onChangeRoast],
  );

  const resolveIndexFromClientX = useCallback((clientX: number): number | null => {
    const el = trackRef.current;
    if (!el) return null;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0) return null;
    const pct = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    return Math.round(pct * (ROAST_STOPS.length - 1));
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
    const idx = resolveIndexFromClientX(e.clientX);
    if (idx !== null) {
      commitIndex(idx);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging) return;
    e.preventDefault();
    const idx = resolveIndexFromClientX(e.clientX);
    if (idx !== null) {
      commitIndex(idx);
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging) return;
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore capture release errors
    }
    setDragging(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const current = selectedIdx >= 0 ? selectedIdx : 0;
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
      e.preventDefault();
      commitIndex(selectedIdx >= 0 ? current + 1 : 0);
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
      e.preventDefault();
      commitIndex(selectedIdx >= 0 ? current - 1 : 0);
    } else if (e.key === 'Home') {
      e.preventDefault();
      commitIndex(0);
    } else if (e.key === 'End') {
      e.preventDefault();
      commitIndex(ROAST_STOPS.length - 1);
    }
  };

  return (
    <div className="space-y-3" data-no-pull-reset>
      {/* Header with active selected roast cleanly opposite ROAST DEVELOPMENT */}
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-xs font-semibold tracking-wide text-zinc-300 uppercase font-mono">
          Roast Development
        </h3>
        <div className="flex items-center gap-2 shrink-0">
          {activeStop ? (
            <>
              <span
                aria-hidden="true"
                className="w-2.5 h-2.5 rounded-full ring-1 ring-white/25 shrink-0 transition-colors duration-200"
                style={{ backgroundColor: activeStop.color }}
              />
              <span className="text-xs font-semibold text-zinc-100 whitespace-nowrap">
                {activeStop.label}
              </span>
            </>
          ) : (
            <span className="text-[11px] font-mono text-zinc-500 whitespace-nowrap">
              Select roast
            </span>
          )}
        </div>
      </div>

      {/* Neutral Dark-Slate Container Matching Origin / Varietal / Process Dropdowns */}
      <div
        className={`bg-[#111216] border rounded-xl px-3.5 py-4 space-y-2 select-none transition-colors ${
          activeStop ? 'border-white/15' : 'border-white/10'
        }`}
      >
        {/* Slider Rail Centered Directly Over the 5 Label Columns (10%..90%) */}
        <div className="mx-[10%]">
          <div
            ref={trackRef}
            role="slider"
            tabIndex={0}
            aria-label="Roast Development"
            aria-valuemin={0}
            aria-valuemax={ROAST_STOPS.length - 1}
            aria-valuenow={selectedIdx >= 0 ? selectedIdx : undefined}
            aria-valuetext={activeStop ? activeStop.label : 'Not selected'}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            onLostPointerCapture={() => setDragging(false)}
            onKeyDown={handleKeyDown}
            style={{ touchAction: 'none' }}
            className={`relative h-8 flex items-center focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-white/30 rounded-lg ${
              dragging ? 'cursor-grabbing' : 'cursor-pointer'
            }`}
          >
            {/* Clean Uniform Neutral Dark-Slate Track Line (#2A2A32) */}
            <div className="w-full h-[3px] rounded-full bg-[#2A2A32]" />

            {/* 5 Progressive Roasted Bean Color Stop Dots on the Line */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 flex items-center justify-between"
            >
              {ROAST_STOPS.map((stop, idx) => {
                const isSelected = idx === selectedIdx;
                return (
                  <span
                    key={stop.id}
                    className={`w-3.5 h-3.5 rounded-full border-2 border-[#111216] ring-1 ring-white/20 transition-transform duration-150 ${
                      isSelected ? 'scale-0 opacity-0' : 'scale-100 opacity-100'
                    }`}
                    style={{ backgroundColor: stop.color }}
                  />
                );
              })}
            </div>

            {/* Active Draggable Thumb in Active Bean Color with Crisp Light Ring */}
            {activeStop && (
              <motion.div
                aria-hidden="true"
                initial={false}
                animate={{
                  left: `${thumbPct}%`,
                  scale: dragging ? 1.14 : 1,
                }}
                transition={{ type: 'spring', stiffness: 480, damping: 34 }}
                className="pointer-events-none absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-5 h-5 rounded-full ring-2 ring-white/90 shadow-[0_2px_10px_rgba(0,0,0,0.65)]"
                style={{
                  backgroundColor: activeStop.color,
                  transition: 'background-color 180ms ease',
                }}
              />
            )}
          </div>
        </div>

        {/* 5 Clean One-Tap Labels Aligned Directly Beneath Each Dot (Zero Warm Tint) */}
        <div className="grid grid-cols-5">
          {ROAST_STOPS.map((stop, idx) => {
            const isActive = idx === selectedIdx;
            return (
              <motion.button
                key={stop.id}
                type="button"
                whileTap={{ scale: 0.96 }}
                aria-pressed={isActive}
                onClick={() => commitIndex(idx)}
                className={`py-1 px-0.5 text-[10px] sm:text-[11px] leading-tight text-center transition-colors cursor-pointer bg-transparent ${
                  isActive
                    ? 'text-zinc-100 font-semibold'
                    : 'text-zinc-500 hover:text-zinc-300 font-medium'
                }`}
              >
                {stop.label}
              </motion.button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
