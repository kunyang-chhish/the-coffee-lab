import React, { useCallback, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { triggerHaptic } from '../utils/audioAndWakeLock';

interface TerracottaStepperProps {
  onIncrement: () => void;
  onDecrement: () => void;
  onHoldIncrement?: () => void;
  onHoldDecrement?: () => void;
  holdDelayMs?: number;
  repeatIntervalMs?: number;
  label: string;
}

export const TerracottaStepper: React.FC<TerracottaStepperProps> = ({
  onIncrement,
  onDecrement,
  onHoldIncrement,
  onHoldDecrement,
  holdDelayMs = 380,
  repeatIntervalMs = 110,
  label,
}) => {
  const holdTimeoutRef = useRef<number | null>(null);
  const repeatIntervalRef = useRef<number | null>(null);
  const handledByPointerRef = useRef(false);

  // Keep latest callbacks in a ref so press-and-hold auto-repeat always reads fresh state
  const callbacksRef = useRef({
    onIncrement,
    onDecrement,
    onHoldIncrement,
    onHoldDecrement,
  });
  callbacksRef.current = {
    onIncrement,
    onDecrement,
    onHoldIncrement,
    onHoldDecrement,
  };

  const stopHold = useCallback(() => {
    if (holdTimeoutRef.current !== null) {
      window.clearTimeout(holdTimeoutRef.current);
      holdTimeoutRef.current = null;
    }
    if (repeatIntervalRef.current !== null) {
      window.clearInterval(repeatIntervalRef.current);
      repeatIntervalRef.current = null;
    }
  }, []);

  useEffect(() => stopHold, [stopHold]);

  const startHold = (direction: 'up' | 'down', e: React.PointerEvent<HTMLButtonElement>) => {
    const hasHold =
      direction === 'up'
        ? Boolean(callbacksRef.current.onHoldIncrement)
        : Boolean(callbacksRef.current.onHoldDecrement);

    if (!hasHold) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;

    e.stopPropagation();
    stopHold();
    handledByPointerRef.current = true;

    // Fire immediate single-tap step (±1) on press
    triggerHaptic('tick');
    if (direction === 'up') {
      callbacksRef.current.onIncrement();
    } else {
      callbacksRef.current.onDecrement();
    }

    // After holdDelayMs (380ms), repeat every repeatIntervalMs (110ms) in ±10 increments
    holdTimeoutRef.current = window.setTimeout(() => {
      const fireHoldStep = () => {
        triggerHaptic('tick');
        if (direction === 'up') {
          callbacksRef.current.onHoldIncrement?.();
        } else {
          callbacksRef.current.onHoldDecrement?.();
        }
      };

      fireHoldStep();
      repeatIntervalRef.current = window.setInterval(fireHoldStep, repeatIntervalMs);
    }, holdDelayMs);
  };

  const handleClick = (direction: 'up' | 'down') => {
    if (handledByPointerRef.current) {
      handledByPointerRef.current = false;
      return;
    }
    triggerHaptic('tick');
    if (direction === 'up') {
      callbacksRef.current.onIncrement();
    } else {
      callbacksRef.current.onDecrement();
    }
  };

  const hasHoldSupport = Boolean(onHoldIncrement || onHoldDecrement);

  return (
    <div className="flex flex-col gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
      <motion.button
        type="button"
        whileTap={{ scale: 0.94 }}
        aria-label={`Increase ${label}`}
        onPointerDown={(e) => startHold('up', e)}
        onPointerUp={stopHold}
        onPointerLeave={stopHold}
        onPointerCancel={stopHold}
        onContextMenu={hasHoldSupport ? (e) => e.preventDefault() : undefined}
        onClick={() => handleClick('up')}
        className="w-7 h-5 rounded-md bg-[#E86F3A] hover:bg-[#F47E4A] active:bg-[#C25222] flex items-center justify-center transition-colors shadow-[inset_0_1px_0_rgba(255,255,255,0.28),0_2px_8px_rgba(232,111,58,0.28)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#FF9466] select-none touch-none"
      >
        <svg viewBox="0 0 12 12" className="w-3 h-3 text-[#000000] fill-current" aria-hidden="true">
          <path d="M6 3L10 8H2L6 3Z" />
        </svg>
      </motion.button>
      <motion.button
        type="button"
        whileTap={{ scale: 0.94 }}
        aria-label={`Decrease ${label}`}
        onPointerDown={(e) => startHold('down', e)}
        onPointerUp={stopHold}
        onPointerLeave={stopHold}
        onPointerCancel={stopHold}
        onContextMenu={hasHoldSupport ? (e) => e.preventDefault() : undefined}
        onClick={() => handleClick('down')}
        className="w-7 h-5 rounded-md bg-[#E86F3A] hover:bg-[#F47E4A] active:bg-[#C25222] flex items-center justify-center transition-colors shadow-[inset_0_1px_0_rgba(255,255,255,0.28),0_2px_8px_rgba(232,111,58,0.28)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#FF9466] select-none touch-none"
      >
        <svg viewBox="0 0 12 12" className="w-3 h-3 text-[#000000] fill-current" aria-hidden="true">
          <path d="M6 9L2 4H10L6 9Z" />
        </svg>
      </motion.button>
    </div>
  );
};
