import { useEffect, useRef, useState } from 'react';

type WebkitWindow = Window & {
  webkitAudioContext?: typeof AudioContext;
};

// Concert marimba pitches (F major 7th palette)
const NOTE_F4 = 349.23;
const NOTE_F5 = 698.46;
const NOTE_A5 = 880.0;
const NOTE_C6 = 1046.5;
const NOTE_E6 = 1318.51;

let sharedAudioCtx: AudioContext | null = null;
let sharedMasterInput: GainNode | null = null;

function getAudioBus(): { ctx: AudioContext; masterIn: GainNode } | null {
  try {
    const AudioCtx = window.AudioContext || (window as WebkitWindow).webkitAudioContext;
    if (!AudioCtx) return null;

    if (!sharedAudioCtx || sharedAudioCtx.state === 'closed') {
      sharedAudioCtx = new AudioCtx();
      sharedMasterInput = null;
    }

    if (sharedAudioCtx.state === 'suspended') {
      sharedAudioCtx.resume().catch(() => {});
    }

    if (!sharedMasterInput) {
      // Master Loudness GainNode (gain = 1.0) -> DynamicsCompressorNode -> destination
      const masterGain = sharedAudioCtx.createGain();
      masterGain.gain.setValueAtTime(1.0, sharedAudioCtx.currentTime);

      const compressor = sharedAudioCtx.createDynamicsCompressor();
      compressor.threshold.setValueAtTime(-12, sharedAudioCtx.currentTime);
      compressor.knee.setValueAtTime(6, sharedAudioCtx.currentTime);
      compressor.ratio.setValueAtTime(6, sharedAudioCtx.currentTime);
      compressor.attack.setValueAtTime(0.002, sharedAudioCtx.currentTime);
      compressor.release.setValueAtTime(0.12, sharedAudioCtx.currentTime);

      masterGain.connect(compressor);
      compressor.connect(sharedAudioCtx.destination);
      sharedMasterInput = masterGain;
    }

    return { ctx: sharedAudioCtx, masterIn: sharedMasterInput };
  } catch {
    return null;
  }
}

/**
 * High-Presence Rosewood Bar Marimba Voice:
 * - High-output triangle fundamental (gain: 0.85 * peakGain)
 * - 2nd-harmonic overtone (2x freq, gain: 0.35 * peakGain, low-pass filtered at 2200 Hz)
 * - Crisp 16ms initial pitch-drop mallet transient (+40 Hz -> target frequency)
 * - Resonant 320ms exponential decay (scalable for lingering arpeggio tails)
 */
function triggerMarimbaNote(
  ctx: AudioContext,
  masterIn: GainNode,
  freq: number,
  startTime: number,
  peakGain = 1.0,
  decaySec = 0.32,
): void {
  const attack = 0.003;
  const pitchDropSec = 0.016;

  // Fundamental: high-output triangle wave with +40 Hz -> target 16ms mallet strike drop
  const fundOsc = ctx.createOscillator();
  const fundGain = ctx.createGain();
  fundOsc.type = 'triangle';
  fundOsc.frequency.setValueAtTime(freq + 40, startTime);
  fundOsc.frequency.exponentialRampToValueAtTime(freq, startTime + pitchDropSec);

  fundGain.gain.setValueAtTime(0.0001, startTime);
  fundGain.gain.linearRampToValueAtTime(0.85 * peakGain, startTime + attack);
  fundGain.gain.exponentialRampToValueAtTime(0.0001, startTime + attack + decaySec);

  fundOsc.connect(fundGain);
  fundGain.connect(masterIn);

  // 2nd-harmonic rosewood overtone (2x frequency, gain: 0.35, low-pass filtered at 2200 Hz)
  const harmFilter = ctx.createBiquadFilter();
  harmFilter.type = 'lowpass';
  harmFilter.frequency.setValueAtTime(2200, startTime);
  harmFilter.Q.setValueAtTime(0.8, startTime);

  const harmOsc = ctx.createOscillator();
  const harmGain = ctx.createGain();
  harmOsc.type = 'sine';
  harmOsc.frequency.setValueAtTime((freq + 40) * 2, startTime);
  harmOsc.frequency.exponentialRampToValueAtTime(freq * 2, startTime + pitchDropSec);

  const harmDecay = Math.max(0.14, decaySec * 0.72);
  harmGain.gain.setValueAtTime(0.0001, startTime);
  harmGain.gain.linearRampToValueAtTime(0.35 * peakGain, startTime + attack);
  harmGain.gain.exponentialRampToValueAtTime(0.0001, startTime + attack + harmDecay);

  harmOsc.connect(harmFilter);
  harmFilter.connect(harmGain);
  harmGain.connect(masterIn);

  fundOsc.start(startTime);
  harmOsc.start(startTime);
  fundOsc.stop(startTime + attack + decaySec + 0.04);
  harmOsc.stop(startTime + attack + harmDecay + 0.04);
}

/**
 * Chime On Preview:
 * Single loud, clear rosewood marimba bar note (F5 / 698.46 Hz).
 */
export function playChimePreview(): void {
  try {
    const bus = getAudioBus();
    if (!bus) return;
    const now = bus.ctx.currentTime + 0.008;
    triggerMarimbaNote(bus.ctx, bus.masterIn, NOTE_F5, now, 0.95, 0.32);
  } catch {
    // Ignore audio errors on restricted devices
  }
}

/**
 * 3-Second Countdown (-3s, -2s, -1s before next pour):
 * Distinct, audible wooden mallet taps (F4 / 349.23 Hz, peak gain 0.65,
 * low-pass filtered at 950 Hz, crisp 85ms decay).
 */
export function playCountdownTick(): void {
  try {
    const bus = getAudioBus();
    if (!bus) return;
    const { ctx, masterIn } = bus;
    const now = ctx.currentTime + 0.005;
    const attack = 0.003;
    const decay = 0.085;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(950, now);
    filter.Q.setValueAtTime(0.9, now);

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(NOTE_F4 + 40, now);
    osc.frequency.exponentialRampToValueAtTime(NOTE_F4, now + 0.014);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.65, now + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + attack + decay);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(masterIn);

    osc.start(now);
    osc.stop(now + attack + decay + 0.03);
  } catch {
    // Ignore audio errors on restricted devices
  }
}

/**
 * Pour Start Cue (0:45, 1:30, etc.):
 * Loud, unmistakable ascending two-note fifth interval (F5 -> C6, peak gain 0.95,
 * spaced 120ms apart).
 */
export function playPourStartChime(): void {
  try {
    const bus = getAudioBus();
    if (!bus) return;
    const { ctx, masterIn } = bus;
    const now = ctx.currentTime + 0.008;

    triggerMarimbaNote(ctx, masterIn, NOTE_F5, now, 0.95, 0.32);
    triggerMarimbaNote(ctx, masterIn, NOTE_C6, now + 0.12, 0.95, 0.38);
  } catch {
    // Ignore audio errors on restricted devices
  }
}

/**
 * Target Drawdown / Brew Time Reached:
 * Full-volume, resolving 4-note major-7th marimba arpeggio
 * (F5 -> A5 -> C6 -> E6, peak gain 1.0, spaced 145ms apart)
 * with warm lingering woody resonance.
 */
export function playDrawdownCompleteChime(): void {
  try {
    const bus = getAudioBus();
    if (!bus) return;
    const { ctx, masterIn } = bus;
    const now = ctx.currentTime + 0.008;

    const notes = [NOTE_F5, NOTE_A5, NOTE_C6, NOTE_E6];
    notes.forEach((hz, idx) => {
      const startTime = now + idx * 0.145;
      const isFinal = idx === notes.length - 1;
      const decay = isFinal ? 0.68 : 0.42;
      triggerMarimbaNote(ctx, masterIn, hz, startTime, 1.0, decay);
    });
  } catch {
    // Ignore audio errors on restricted devices
  }
}

export type HapticPattern = 'tick' | 'toggle' | 'timerStart' | 'stageCue';

const HAPTIC_VIBRATION_PATTERNS: Record<HapticPattern, number | number[]> = {
  tick: 6,
  toggle: 10,
  timerStart: [12, 35, 18],
  stageCue: [15, 45, 15],
};

const HAPTIC_AUDIO_OFFSETS_MS: Record<HapticPattern, number[]> = {
  tick: [0],
  toggle: [0],
  timerStart: [0, 47],
  stageCue: [0, 60],
};

const HAPTIC_AUDIO_GAIN: Record<HapticPattern, number> = {
  tick: 0.04,
  toggle: 0.055,
  timerStart: 0.06,
  stageCue: 0.06,
};

let hapticSoundEnabled = true;
let lastHapticPattern: HapticPattern | null = null;
let lastHapticTimestamp = 0;

export function setHapticSoundEnabled(enabled: boolean): void {
  hapticSoundEnabled = enabled;
}

/**
 * Ultra-soft 1.8ms 120Hz Web Audio micro-tick pulse fallback for iOS Safari
 * and devices where navigator.vibrate is unavailable. Completely silent when muted.
 */
function playMicroTickFallback(pattern: HapticPattern): void {
  if (!hapticSoundEnabled) return;
  try {
    const bus = getAudioBus();
    if (!bus) return;
    const { ctx, masterIn } = bus;
    const baseTime = ctx.currentTime + 0.002;
    const peakGain = HAPTIC_AUDIO_GAIN[pattern];
    const offsets = HAPTIC_AUDIO_OFFSETS_MS[pattern];

    offsets.forEach((offsetMs) => {
      const startTime = baseTime + offsetMs / 1000;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(120, startTime);

      gain.gain.setValueAtTime(0.0001, startTime);
      gain.gain.linearRampToValueAtTime(peakGain, startTime + 0.0004);
      gain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.0018);

      osc.connect(gain);
      gain.connect(masterIn);

      osc.start(startTime);
      osc.stop(startTime + 0.004);
    });
  } catch {
    // Ignore restricted audio context errors
  }
}

/**
 * Central smooth haptic feedback helper with 24ms dedup guard to prevent
 * touch + synthetic click double-firing. Uses navigator.vibrate when available
 * and falls back to an ultra-soft 120Hz micro-tick pulse on iOS Safari.
 */
export function triggerHaptic(pattern: HapticPattern): void {
  const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
  if (pattern === lastHapticPattern && now - lastHapticTimestamp < 24) {
    return;
  }
  lastHapticPattern = pattern;
  lastHapticTimestamp = now;

  let vibrated = false;
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try {
      vibrated = Boolean(navigator.vibrate(HAPTIC_VIBRATION_PATTERNS[pattern]));
    } catch {
      vibrated = false;
    }
  }

  if (!vibrated) {
    playMicroTickFallback(pattern);
  }
}

export function useScreenWakeLock(shouldStayAwake: boolean): boolean {
  const [wakeLockActive, setWakeLockActive] = useState(false);
  const wakeLockRef = useRef<WakeLockSentinel | null>(null);

  useEffect(() => {
    let cancelled = false;

    const requestWakeLock = async () => {
      if (typeof navigator === 'undefined' || !('wakeLock' in navigator)) return;
      try {
        const sentinel = await navigator.wakeLock.request('screen');
        if (cancelled) {
          sentinel.release().catch(() => {});
          return;
        }
        wakeLockRef.current = sentinel;
        setWakeLockActive(true);
        sentinel.addEventListener('release', () => {
          setWakeLockActive(false);
        });
      } catch {
        setWakeLockActive(false);
      }
    };

    const releaseWakeLock = async () => {
      if (wakeLockRef.current) {
        try {
          await wakeLockRef.current.release();
        } catch {
          // Ignore release error
        }
        wakeLockRef.current = null;
      }
      setWakeLockActive(false);
    };

    if (shouldStayAwake) {
      requestWakeLock();
    } else {
      releaseWakeLock();
    }

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible' && shouldStayAwake) {
        requestWakeLock();
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      releaseWakeLock();
    };
  }, [shouldStayAwake]);

  return wakeLockActive;
}
