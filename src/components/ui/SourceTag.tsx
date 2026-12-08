import { Database, FlaskConical } from 'lucide-react';
import { SOURCE_INFO, type DataSource } from '../../data/sources';

/** Small label saying where the numbers next to it come from. */
export function SourceTag({ source, onDark = false }: { source: DataSource; onDark?: boolean }) {
  const s = SOURCE_INFO[source];
  const Icon = s.real ? Database : FlaskConical;
  const cls = s.real
    ? onDark ? 'border-[#6ee08a] text-[#a6f0b8]' : 'border-good/40 bg-green-50 text-good'
    : onDark ? 'border-dashed border-current' : 'border-dashed border-zinc-500 bg-zinc-50 text-zinc-700';
  return (
    <span data-source={source} title={s.detail}
      className={`inline-flex shrink-0 items-center gap-1 border px-1.5 py-px font-display text-[9.5px] uppercase tracking-[0.12em] ${cls}`}>
      <Icon className="h-3 w-3" aria-hidden />
      {s.label}
    </span>
  );
}
