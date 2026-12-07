/** Small date helpers shared by services (local calendar days, ISO yyyy-mm-dd). */
import type { DatePreset, DateRange } from './types';

const DAY = 86_400_000;

export function toIso(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}
export function fromIso(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
}
export function today(): Date {
  const n = new Date();
  return new Date(n.getFullYear(), n.getMonth(), n.getDate());
}
export function dateForDaysAgo(i: number): string {
  const t = today();
  return toIso(new Date(t.getFullYear(), t.getMonth(), t.getDate() - i));
}
export function daysAgo(iso: string): number {
  return Math.round((today().getTime() - fromIso(iso).getTime()) / DAY);
}

export const PRESET_DAYS: Record<Exclude<DatePreset, 'custom'>, number> = { '7d': 7, '28d': 28, '90d': 90, '180d': 180 };
export const PRESET_LABEL: Record<DatePreset, string> = {
  '7d': 'Last 7 days', '28d': 'Last 28 days', '90d': 'Last 90 days', '180d': 'Last 6 months', custom: 'Custom',
};

export function presetRange(preset: Exclude<DatePreset, 'custom'>): DateRange {
  const n = PRESET_DAYS[preset];
  return { preset, from: dateForDaysAgo(n - 1), to: dateForDaysAgo(0) };
}

/** Inclusive day-index window [startAgo (older, larger), endAgo (newer, smaller)] plus length. */
export function rangeWindow(range: DateRange): { startAgo: number; endAgo: number; length: number } {
  const endAgo = Math.max(0, daysAgo(range.to));
  const startAgo = Math.max(endAgo, daysAgo(range.from));
  return { startAgo, endAgo, length: startAgo - endAgo + 1 };
}
/** The equal-length window immediately before the selected one. */
export function previousWindow(range: DateRange) {
  const w = rangeWindow(range);
  return { startAgo: w.startAgo + w.length, endAgo: w.endAgo + w.length, length: w.length };
}

export function shortDate(iso: string): string {
  return fromIso(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}
