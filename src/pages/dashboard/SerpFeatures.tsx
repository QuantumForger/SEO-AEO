import { ArrowDownRight, ArrowUpRight } from 'lucide-react';
import { DASHBOARD_SOURCE } from '../../data/sources';
import { rankingsService, SERP_FEATURE_LABEL, shortDate } from '../../data';
import { useFilters } from '../../context/FiltersContext';
import { useServiceData } from '../../hooks/useServiceData';
import { Widget } from '../../components/ui/Widget';

const MAX_EVENTS = 8;

export function SerpFeatures({ className }: { className?: string }) {
  const { filters } = useFilters();
  const state = useServiceData(() => rankingsService.getSerpFeatureReport(filters), JSON.stringify(filters));

  return (
    <Widget
      source={DASHBOARD_SOURCE}
      title="SERP feature wins & losses"
      subtitle="Changes in the selected range · held = owned on the last day"
      info="Local Pack, AI Overview, People Also Ask and Featured Snippet ownership on tracked keywords, checked daily."
      state={state}
      isEmpty={(d) => d.summary.every((s) => s.available === 0)}
      emptyTitle="No SERP features tracked for this filter"
      className={className}
    >
      {(d) => (
        <div>
          <div className="mx-5 grid grid-cols-2 gap-px border border-zinc-200 bg-zinc-200 sm:grid-cols-4">
            {d.summary.map((s) => (
              <div key={s.feature} className="bg-white px-3 py-2.5">
                <p className="text-[11px] font-medium leading-tight text-zinc-600">{SERP_FEATURE_LABEL[s.feature]}</p>
                <p className="mt-1 font-display text-2xl leading-none text-navy tabular">
                  {s.held}<span className="font-sans text-xs text-zinc-500">/{s.available} held</span>
                </p>
                <div className="mt-1.5 flex gap-3 text-xs font-medium tabular">
                  <span className="inline-flex items-center gap-0.5 text-good"><ArrowUpRight className="h-3 w-3" aria-hidden />{s.wins}<span className="sr-only"> wins</span></span>
                  <span className="inline-flex items-center gap-0.5 text-bad"><ArrowDownRight className="h-3 w-3" aria-hidden />{s.losses}<span className="sr-only"> losses</span></span>
                </div>
              </div>
            ))}
          </div>
          <div className="px-5 pb-4">
            <p className="label-caps pb-1.5 pt-4 text-zinc-500">
              Latest changes {d.events.length > MAX_EVENTS && <span className="normal-case tracking-normal text-zinc-400">· {MAX_EVENTS} of {d.events.length}</span>}
            </p>
            {d.events.length === 0 ? (
              <p className="text-xs text-zinc-500">No feature changes in this range.</p>
            ) : (
              <ul>
                {d.events.slice(0, MAX_EVENTS).map((e) => (
                  <li key={e.id} className="flex items-center gap-2 px-2.5 py-2 text-xs odd:bg-zinc-100/70">
                    {e.type === 'win'
                      ? <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-good" aria-label="Win" />
                      : <ArrowDownRight className="h-3.5 w-3.5 shrink-0 text-bad" aria-label="Loss" />}
                    <span className="w-12 shrink-0 text-zinc-500 tabular">{shortDate(e.date)}</span>
                    <span className="min-w-0 flex-1 truncate">
                      <span className="font-medium text-navy">{SERP_FEATURE_LABEL[e.feature]}</span>
                      <span className="text-zinc-500"> · {e.keyword}</span>
                    </span>
                    {e.competitor && (
                      <span className="hidden shrink-0 truncate text-[11px] text-zinc-500 sm:inline">
                        {e.type === 'loss' ? 'to' : 'from'} {e.competitor}
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </Widget>
  );
}
