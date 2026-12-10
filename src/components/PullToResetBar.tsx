import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { RotateCcw } from 'lucide-react';

interface PullToResetBarProps {
  enabled: boolean;
  onReset: () => void;
}

const RESET_THRESHOLD_PX = 75;
const MAX_PULL_PX = 112;
const ACTIVATION_DEADZONE_PX = 12;

function getPageScrollTop(): number {
  if (typeof window === 'undefined') return 0;
  return Math.max(
    window.scrollY || 0,
    document.documentElement?.scrollTop || 0,
    document.body?.scrollTop || 0,
  );
}

/**
 * Only block elements that genuinely own pointer dragging, typing, or scrollable menus.
 * Normal buttons, cards, and labels should still allow vertical pull-down-to-reset
 * once the user drags clearly downward past the deadzone.
 */
function isDragBlockingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;
  return Boolean(
    target.closest(
      'input, textarea, select, [contenteditable="true"], [role="application"], [role="listbox"], [role="slider"], [data-no-pull-reset]',
    ),
  );
}

function triggerSubtleHaptic(): void {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(10);
    }
  } catch {
    // Ignore unsupported vibration environments
  }
}

export const PullToResetBar: React.FC<PullToResetBarProps> = ({ enabled, onReset }) => {
  const [pullDistance, setPullDistance] = useState(0);
  const [isPulling, setIsPulling] = useState(false);

  const onResetRef = useRef(onReset);
  onResetRef.current = onReset;

  const pullDistanceRef = useRef(0);
  const startYRef = useRef<number | null>(null);
  const startXRef = useRef<number | null>(null);
  const activeTypeRef = useRef<'touch' | 'mouse' | null>(null);
  const engagedRef = useRef(false);
  const hapticFiredRef = useRef(false);
  const suppressNextClickRef = useRef(false);

  useEffect(() => {
    if (!enabled) {
      startYRef.current = null;
      startXRef.current = null;
      activeTypeRef.current = null;
      engagedRef.current = false;
      hapticFiredRef.current = false;
      pullDistanceRef.current = 0;
      setPullDistance(0);
      setIsPulling(false);
      return;
    }

    const computePull = (rawDeltaY: number): number => {
      const adjusted = Math.max(0, rawDeltaY - ACTIVATION_DEADZONE_PX);
      if (adjusted <= RESET_THRESHOLD_PX) {
        return adjusted;
      }
      return Math.min(
        MAX_PULL_PX,
        RESET_THRESHOLD_PX + (adjusted - RESET_THRESHOLD_PX) * 0.35,
      );
    };

    const finishGesture = () => {
      const wasEngaged = engagedRef.current;
      const shouldReset = wasEngaged && pullDistanceRef.current >= RESET_THRESHOLD_PX;
      startYRef.current = null;
      startXRef.current = null;
      activeTypeRef.current = null;
      engagedRef.current = false;
      hapticFiredRef.current = false;
      pullDistanceRef.current = 0;
      setPullDistance(0);
      setIsPulling(false);

      if (wasEngaged) {
        suppressNextClickRef.current = true;
        window.setTimeout(() => {
          suppressNextClickRef.current = false;
        }, 120);
      }

      if (shouldReset) {
        onResetRef.current();
      }
    };

    const handleStart = (
      clientX: number,
      clientY: number,
      target: EventTarget | null,
      kind: 'touch' | 'mouse',
    ) => {
      if (getPageScrollTop() > 2) return;
      if (isDragBlockingTarget(target)) return;
      startXRef.current = clientX;
      startYRef.current = clientY;
      activeTypeRef.current = kind;
      engagedRef.current = false;
      hapticFiredRef.current = false;
    };

    const handleMove = (
      clientX: number,
      clientY: number,
      kind: 'touch' | 'mouse',
      preventDefault?: () => void,
    ) => {
      if (
        activeTypeRef.current !== kind ||
        startYRef.current === null ||
        startXRef.current === null
      ) {
        return;
      }

      if (getPageScrollTop() > 2 && !engagedRef.current) {
        startYRef.current = null;
        startXRef.current = null;
        activeTypeRef.current = null;
        return;
      }

      const deltaY = clientY - startYRef.current;
      const deltaX = clientX - startXRef.current;

      if (!engagedRef.current) {
        if (deltaY <= ACTIVATION_DEADZONE_PX) {
          if (deltaY < -6) {
            // User scrolled upward/normally; cancel gesture tracking
            startYRef.current = null;
            startXRef.current = null;
            activeTypeRef.current = null;
          }
          return;
        }
        // Require clearly vertical downward motion
        if (Math.abs(deltaX) > deltaY * 0.85) {
          startYRef.current = null;
          startXRef.current = null;
          activeTypeRef.current = null;
          return;
        }
        engagedRef.current = true;
        setIsPulling(true);
      }

      if (deltaY <= 0) {
        pullDistanceRef.current = 0;
        hapticFiredRef.current = false;
        setPullDistance(0);
        return;
      }

      preventDefault?.();

      const nextDist = computePull(deltaY);
      pullDistanceRef.current = nextDist;
      setPullDistance(nextDist);

      if (nextDist >= RESET_THRESHOLD_PX && !hapticFiredRef.current) {
        hapticFiredRef.current = true;
        triggerSubtleHaptic();
      } else if (nextDist < RESET_THRESHOLD_PX && hapticFiredRef.current) {
        hapticFiredRef.current = false;
      }
    };

    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length !== 1) return;
      const t = e.touches[0];
      handleStart(t.clientX, t.clientY, e.target, 'touch');
    };

    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length !== 1) return;
      const t = e.touches[0];
      handleMove(t.clientX, t.clientY, 'touch', () => {
        if (e.cancelable) e.preventDefault();
      });
    };

    const onTouchEnd = () => {
      if (activeTypeRef.current === 'touch') {
        finishGesture();
      }
    };

    const onMouseDown = (e: MouseEvent) => {
      if (e.button !== 0) return;
      handleStart(e.clientX, e.clientY, e.target, 'mouse');
    };

    const onMouseMove = (e: MouseEvent) => {
      if (activeTypeRef.current !== 'mouse') return;
      if ((e.buttons & 1) === 0) {
        finishGesture();
        return;
      }
      handleMove(e.clientX, e.clientY, 'mouse', () => {
        e.preventDefault();
      });
    };

    const onMouseUp = () => {
      if (activeTypeRef.current === 'mouse') {
        finishGesture();
      }
    };

    const onClickCapture = (e: MouseEvent) => {
      if (suppressNextClickRef.current) {
        e.preventDefault();
        e.stopPropagation();
        suppressNextClickRef.current = false;
      }
    };

    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: false });
    window.addEventListener('touchend', onTouchEnd, { passive: true });
    window.addEventListener('touchcancel', onTouchEnd, { passive: true });

    window.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
    window.addEventListener('click', onClickCapture, true);

    return () => {
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('touchend', onTouchEnd);
      window.removeEventListener('touchcancel', onTouchEnd);

      window.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
      window.removeEventListener('click', onClickCapture, true);
    };
  }, [enabled]);

  if (!enabled || pullDistance <= 0) {
    return null;
  }

  const progress = Math.min(1, pullDistance / RESET_THRESHOLD_PX);
  const isReady = pullDistance >= RESET_THRESHOLD_PX;
  const translateY = Math.min(20, (pullDistance / RESET_THRESHOLD_PX) * 14);
  const iconRotation = Math.round(progress * 180);

  const indicator = (
    <div
      aria-live="polite"
      className="pointer-events-none flex justify-center px-4"
      style={{
        position: 'fixed',
        top: '60px',
        left: 0,
        right: 0,
        zIndex: 50,
        opacity: Math.min(1, progress * 1.35),
        transform: `translateY(${translateY}px)`,
        transition: isPulling ? 'none' : 'transform 200ms ease, opacity 200ms ease',
      }}
    >
      <div
        className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-full backdrop-blur-xl border text-xs font-medium shadow-[0_10px_28px_rgba(0,0,0,0.55)] transition-colors ${
          isReady
            ? 'bg-[#181615]/95 border-[#C86D44]/80 text-[#E59670]'
            : 'bg-[#181615]/90 border-[rgba(255,245,235,0.1)] text-zinc-300'
        }`}
      >
        <RotateCcw
          className={`w-3.5 h-3.5 shrink-0 ${isReady ? 'text-[#C86D44]' : 'text-zinc-400'}`}
          style={{
            transform: `rotate(${iconRotation}deg)`,
            transition: isPulling ? 'none' : 'transform 180ms ease',
          }}
        />
        <span>
          {isReady ? 'Release to reset to blank defaults' : 'Pull down to reset form...'}
        </span>
      </div>
    </div>
  );

  if (typeof document !== 'undefined') {
    return createPortal(indicator, document.body);
  }
  return indicator;
};
