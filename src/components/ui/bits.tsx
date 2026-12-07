import type { ReactNode } from 'react';
import { ArrowDown, ArrowUp, ChevronDown, ChevronUp, ChevronsUpDown, Minus } from 'lucide-react';
import type { InsightSeverity, PriorityTag } from '../../data';

export const fmtInt = (n: number) => Math.round(n).toLocaleString('en-US');
export const fmtPct = (n: number, digits = 1) => `${(n * 100).toFixed(digits)}%`;

/** Up/down movement indicator. `value` > 0 is good. */
export function Movement({ value, suffix = '', precision = 0 }: { value: number | null; suffix?: string; precision?: number }) {
  if (value == null) return <span className="text-xs text-zinc-400">—</span>;
  const v = Number(value.toFixed(precision));
  if (v === 0)
    return (
      <span className="inline-flex items-center gap-0.5 text-xs text-zinc-500 tabular">
        <Minus className="h-3 w-3" aria-hidden /> 0<span className="sr-only"> no change</span>
      </span>
    );
  const up = v > 0;
  return (
    <span className={`inline-flex items-center gap-0.5 text-xs font-medium tabular ${up ? 'text-good' : 'text-bad'}`}>
      {up ? <ArrowUp className="h-3 w-3" aria-hidden /> : <ArrowDown className="h-3 w-3" aria-hidden />}
      {Math.abs(v).toFixed(precision)}
      {suffix}
      <span className="sr-only">{up ? ' improved' : ' declined'}</span>
    </span>
  );
}

export function TagPill({ tag }: { tag: PriorityTag }) {
  const cls = tag === 'Money' ? 'border-navy bg-navy text-gold' : 'border-zinc-300 bg-zinc-50 text-zinc-600';
  return <span className={`inline-flex border px-1.5 py-px font-display text-[9px] uppercase tracking-[0.12em] ${cls}`}>{tag}</span>;
}

export function SeverityBadge({ severity }: { severity: InsightSeverity }) {
  const map = {
    high: 'text-bad bg-red-50 border-red-100',
    medium: 'text-navy bg-gold border-gold',
    low: 'text-zinc-600 bg-zinc-50 border-zinc-300',
  } as const;
  return <span className={`inline-flex border px-1.5 py-px font-display text-[9px] uppercase tracking-[0.12em] ${map[severity]}`}>{severity}</span>;
}

export type SortDir = 'asc' | 'desc';
export function SortHeader<K extends string>({ label, col, sort, onSort, align = 'right', title }: {
  label: ReactNode; col: K; sort: { col: K; dir: SortDir }; onSort: (c: K) => void; align?: 'left' | 'right'; title?: string;
}) {
  const active = sort.col === col;
  const Icon = !active ? ChevronsUpDown : sort.dir === 'asc' ? ChevronUp : ChevronDown;
  return (
    <th scope="col" className={`px-3 py-2.5 font-semibold text-navy ${align === 'right' ? 'text-right' : 'text-left'}`}
      aria-sort={active ? (sort.dir === 'asc' ? 'ascending' : 'descending') : 'none'}>
      <button onClick={() => onSort(col)} title={title}
        className={`inline-flex items-center gap-1 whitespace-nowrap hover:text-navy ${active ? 'text-navy' : ''} ${align === 'right' ? 'flex-row-reverse' : ''}`}>
        {label}
        <Icon className={`h-3 w-3 ${active ? 'text-navy' : 'text-zinc-400'}`} aria-hidden />
      </button>
    </th>
  );
}

export function useSortToggle<K extends string>(setSort: (fn: (s: { col: K; dir: SortDir }) => { col: K; dir: SortDir }) => void) {
  return (col: K) => setSort((s) => (s.col === col ? { col, dir: s.dir === 'asc' ? 'desc' : 'asc' } : { col, dir: 'desc' }));
}
