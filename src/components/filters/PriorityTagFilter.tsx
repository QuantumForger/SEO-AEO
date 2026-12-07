import { Check } from 'lucide-react';
import { PRIORITY_TAGS } from '../../data';
import { useFilters } from '../../context/FiltersContext';

export function PriorityTagFilter() {
  const { filters, toggleTag } = useFilters();
  return (
    <div role="group" aria-label="Priority tags" className="inline-flex h-9 items-center border border-navy-muted bg-navy-panel p-0.5">
      {PRIORITY_TAGS.map((t) => {
        const on = filters.tags.includes(t);
        return (
          <button
            key={t}
            onClick={() => toggleTag(t)}
            aria-pressed={on}
            className={`inline-flex h-full items-center gap-1 px-2.5 font-display text-[11px] uppercase tracking-[0.1em] ${on ? 'bg-navy text-white' : 'text-zinc-400 hover:text-white'}`}
          >
            <Check className={`h-3 w-3 ${on ? 'text-gold' : 'opacity-0'}`} aria-hidden />
            {t}
          </button>
        );
      })}
    </div>
  );
}
