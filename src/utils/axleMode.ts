import type React from 'react';
import type { AxleMode } from '../types/coffee';

export const STORAGE_KEY_AXLE_MODE = 'the_coffee_lab_axle_mode_v1';

export const MASAI_RED_HEX = '#E12D39';

export const MASAI_RED_TEXT_STYLE: React.CSSProperties = {
  color: '#E12D39',
  textShadow: '0 0 12px rgba(225, 45, 57, 0.28)',
};

/**
 * Converts canonical Standard C40 clicks (30 µm/click) into the active display scale.
 * Red Clix doubles the thread pitch resolution (15 µm/click → 2× clicks).
 */
export function toDisplayClicks(standardClicks: number, axleMode: AxleMode): number {
  if (axleMode === 'redclix') {
    return Math.round(standardClicks * 2);
  }
  return Math.round(standardClicks);
}

/**
 * Converts a display click value back into canonical Standard C40 clicks (15..35, 0.5 step precision).
 */
export function fromDisplayClicks(displayClicks: number, axleMode: AxleMode): number {
  const raw = axleMode === 'redclix' ? displayClicks / 2 : displayClicks;
  const snapped = Math.round(raw * 2) / 2;
  return Math.max(15, Math.min(35, snapped));
}

/**
 * Clamps and normalizes canonical standard clicks while preserving 0.5-click Red Clix precision.
 */
export function normalizeStandardClicks(standardClicks: number): number {
  const snapped = Math.round(standardClicks * 2) / 2;
  return Math.max(15, Math.min(35, snapped));
}

export function formatClicksUnit(axleMode: AxleMode, displayCount?: number): string {
  if (axleMode === 'redclix') return 'Red Clix';
  return displayCount === 1 ? 'click' : 'clicks';
}

export function formatClicksCompact(standardClicks: number, axleMode: AxleMode): string {
  const value = toDisplayClicks(standardClicks, axleMode);
  return axleMode === 'redclix' ? `${value} Red Clix` : `${value}c`;
}
