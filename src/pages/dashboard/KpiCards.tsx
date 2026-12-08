import { ArrowDown, ArrowUp, Info, Minus } from 'lucide-react';
import { dashboardService, type DashboardKpis, type KpiValue } from '../../data';
import { useFilters } from '../../context/FiltersContext';
import { useServiceData } from '../../hooks/useServiceData';
import { ErrorState } from '../../components/ui/Widget';
import { fmtInt } from '../../components/ui/bits';
import { SourceTag } from '../../components/ui/SourceTag';
import { DASHBOARD_SOURCE } from '../../data/sources';

/** Tile tones from the brand palette. Gold carries navy text (never gold text on white). */
type Tone = 'navy' | 'panel' | 'gold' | 'muted';
const TONE: Record<Tone, { bg: string; fold: string; text: string; sub: string; good: string; bad: string; flat: string }> = {
  navy: { bg: 'bg-navy', fold: 'bg-navy-panel', text: 'text-white', sub: 'text-zinc-300', good: 'text-[#6ee08a]', bad: 'text-[#ff8f8f]', flat: 'text-zinc-300' },
  panel: { bg: 'bg-navy-panel', fold: 'bg-navy-muted', text: 'text-white', sub: 'text-zinc-300', good: 'text-[#6ee08a]', bad: 'text-[#ff9a9a]', flat: 'text-zinc-300' },
  gold: { bg: 'bg-gold', fold: 'bg-gold-soft', text: 'text-navy', sub: 'text-navy/75', good: 'text-[#0b5a1d]', bad: 'text-[#8a1616]', flat: 'text-navy/75' },
  muted: { bg: 'bg-navy-muted', fold: 'bg-zinc-400', text: 'text-white', sub: 'text-zinc-200', good: 'text-[#8af0a3]', bad: 'text-[#ffb3b3]', flat: 'text-zinc-200' },
};

const CARDS: { key: keyof DashboardKpis; label: string; tone: Tone; format: (n: number) => string }[] = [
  { key: 'organicLeads', label: 'Organic leads', tone: 'navy', format: fmtInt },
  { key: 'organicConversions', label: 'Organic conversions', tone: 'panel', format: fmtInt },
  { key: 'avgPriorityRank', label: 'Avg. rank · priority keywords', tone: 'gold', format: (n) => (n ? n.toFixed(1) : '—') },
  { key: 'aiCitations', label: 'AI citations', tone: 'muted', format: fmtInt },
];

export function KpiCards() {
  const { filters } = useFilters();
  const state = useServiceData(() => dashboardService.getKpis(filters), JSON.stringify(filters));

  if (state.status === 'error')
    return (
      <div className="border-t-[3px] border-gold bg-white">
        <ErrorState message={state.error.message} onRetry={state.retry} />
      </div>
    );

  return (
    <div data-testid="kpi-tiles" className={`grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4 ${state.status === 'loading' && state.data ? 'opacity-70' : ''}`} aria-busy={state.status === 'loading'}>
      {CARDS.map((c) => (
        <KpiTile key={c.key} label={c.label} tone={c.tone} kpi={state.data?.[c.key] ?? null} format={c.format}
          days={Math.round((Date.parse(filters.dateRange.to) - Date.parse(filters.dateRange.from)) / 86_400_000) + 1} />
      ))}
    </div>
  );
}

const FOLD = 30; // px, folded top-right corner

function KpiTile({ label, kpi, format, days, tone }: { label: string; kpi: KpiValue | null; format: (n: number) => string; days: number; tone: Tone }) {
  const t = TONE[tone];
  return (
    <div className={`relative min-h-[140px] overflow-hidden px-5 py-4 ${t.bg} ${t.text}`}
      style={{ clipPath: `polygon(0 0, calc(100% - ${FOLD}px) 0, 100% ${FOLD}px, 100% 100%, 0 100%)` }}>
      {/* folded corner */}
      <span className={`absolute right-0 top-0 ${t.fold}`} style={{ width: FOLD, height: FOLD, clipPath: 'polygon(0 0, 0 100%, 100% 100%)' }} aria-hidden />
      <Reticle className="pointer-events-none absolute -bottom-6 -right-4 h-28 w-28 opacity-[0.13]" />

      {kpi == null ? (
        <div className="space-y-2.5" role="status" aria-label="Loading">
          <div className="h-8 w-24 animate-pulse bg-current opacity-15" />
          <div className="h-4 w-36 animate-pulse bg-current opacity-15" />
          <div className="h-3 w-28 animate-pulse bg-current opacity-10" />
        </div>
      ) : (
        <div className="relative">
          <div className="flex items-baseline gap-2.5">
            <span className="font-display text-[30px] leading-none tabular">{format(kpi.value)}</span>
            <KpiDelta kpi={kpi} tone={t} />
          </div>
          <p className="mt-2.5 flex items-center gap-1.5 text-[15px]">
            {label}
            <span title={kpi.definition} aria-label={kpi.definition} className="cursor-help opacity-70"><Info className="h-3.5 w-3.5" /></span>
          </p>
          <p className={`mt-1 truncate text-[11px] ${t.sub}`}>
            vs prev. {days}d ({format(kpi.previous)}) · {kpi.context}
          </p>
          <div className="mt-2"><SourceTag source={DASHBOARD_SOURCE} onDark /></div>
        </div>
      )}
    </div>
  );
}

function KpiDelta({ kpi, tone }: { kpi: KpiValue; tone: (typeof TONE)[Tone] }) {
  if (!kpi.previous && !kpi.value) return null;
  if (kpi.lowerIsBetter) {
    if (!kpi.value || !kpi.previous) return null;
    const gain = kpi.previous - kpi.value; // positions gained
    return <DeltaChip tone={tone} good={gain > 0} flat={Math.abs(gain) < 0.05} up={gain > 0} text={`${Math.abs(gain).toFixed(1)} pos`} />;
  }
  if (!kpi.previous) return <span className={`text-xs ${tone.flat}`}>new</span>;
  const pct = (kpi.value - kpi.previous) / kpi.previous;
  return <DeltaChip tone={tone} good={pct > 0} flat={Math.abs(pct) < 0.005} up={pct > 0} text={`${Math.abs(pct * 100).toFixed(0)}%`} />;
}

function DeltaChip({ tone, good, flat, up, text }: { tone: (typeof TONE)[Tone]; good: boolean; flat: boolean; up: boolean; text: string }) {
  if (flat) return <span className={`inline-flex items-center gap-0.5 text-sm ${tone.flat}`}><Minus className="h-3.5 w-3.5" />0%</span>;
  return (
    <span className={`inline-flex items-center gap-0.5 text-sm font-semibold tabular ${good ? tone.good : tone.bad}`}>
      {up ? <ArrowUp className="h-3.5 w-3.5" aria-hidden /> : <ArrowDown className="h-3.5 w-3.5" aria-hidden />}
      {text}
      <span className="sr-only">{good ? 'better' : 'worse'} than previous period</span>
    </span>
  );
}

/** HUD-style targeting reticle (brand imagery: thin keylines, no photorealism). */
function Reticle({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" className={className} fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <circle cx="50" cy="50" r="34" />
      <circle cx="50" cy="50" r="18" />
      <circle cx="50" cy="50" r="2.5" fill="currentColor" />
      <path d="M50 4v20M50 76v20M4 50h20M76 50h20" />
    </svg>
  );
}
