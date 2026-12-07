import { useEffect, useRef, useState } from 'react';
import { Calendar } from 'lucide-react';
import { dateForDaysAgo, presetRange, PRESET_LABEL, shortDate, type DatePreset } from '../../data';
import { useFilters } from '../../context/FiltersContext';

const PRESETS: Exclude<DatePreset, 'custom'>[] = ['7d', '28d', '90d', '180d'];
const MIN = () => dateForDaysAgo(364);
const MAX = () => dateForDaysAgo(0);

export function DateRangePicker() {
  const { filters, setDateRange } = useFilters();
  const { dateRange } = filters;
  const [open, setOpen] = useState(false);
  const [from, setFrom] = useState(dateRange.from);
  const [to, setTo] = useState(dateRange.to);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => { setFrom(dateRange.from); setTo(dateRange.to); }, [dateRange]);
  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('mousedown', onDoc); document.removeEventListener('keydown', onKey); };
  }, [open]);

  const valid = from <= to && from >= MIN() && to <= MAX();

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-haspopup="dialog"
        className="inline-flex h-9 items-center gap-2 border border-navy-muted bg-navy-panel px-3 font-display text-[12px] uppercase tracking-[0.08em] text-white hover:border-zinc-400"
      >
        <Calendar className="h-4 w-4 text-gold" aria-hidden />
        <span>{PRESET_LABEL[dateRange.preset]}</span>
        <span className="hidden text-zinc-300 sm:inline">· {shortDate(dateRange.from)} – {shortDate(dateRange.to)}</span>
      </button>
      {open && (
        <div role="dialog" aria-label="Date range" className="absolute left-0 top-10 z-30 w-72 border-t-[3px] border-gold bg-white p-2 shadow-xl">
          <div className="grid grid-cols-2 gap-1">
            {PRESETS.map((p) => (
              <button
                key={p}
                onClick={() => { setDateRange(presetRange(p)); setOpen(false); }}
                className={`px-2 py-1.5 text-left text-xs ${dateRange.preset === p ? 'bg-navy font-medium text-white' : 'text-zinc-700 hover:bg-zinc-50'}`}
              >
                {PRESET_LABEL[p]}
              </button>
            ))}
          </div>
          <div className="mt-2 border-t border-zinc-100 pt-2">
            <p className="label-caps px-1 text-zinc-500">Custom</p>
            <div className="mt-1.5 grid grid-cols-2 gap-2 px-1">
              <label className="text-[11px] text-zinc-500">From
                <input type="date" value={from} min={MIN()} max={to} onChange={(e) => setFrom(e.target.value)}
                  className="mt-0.5 w-full border border-zinc-300 px-1.5 py-1 text-xs text-zinc-800" />
              </label>
              <label className="text-[11px] text-zinc-500">To
                <input type="date" value={to} min={from} max={MAX()} onChange={(e) => setTo(e.target.value)}
                  className="mt-0.5 w-full border border-zinc-300 px-1.5 py-1 text-xs text-zinc-800" />
              </label>
            </div>
            <div className="mt-2 flex items-center justify-between px-1">
              <span className="text-[11px] text-zinc-400">Up to 12 months back</span>
              <button
                disabled={!valid}
                onClick={() => { setDateRange({ preset: 'custom', from, to }); setOpen(false); }}
                className="bg-gold px-3 py-1 font-display text-[11px] uppercase tracking-[0.12em] text-navy hover:bg-gold-soft disabled:bg-zinc-200 disabled:text-zinc-500"
              >
                Apply
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
