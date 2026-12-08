import { useMemo, useState } from 'react';
import { DASHBOARD_SOURCE } from '../../data/sources';
import { pagesService, type PageLeadsRow } from '../../data';
import { useFilters } from '../../context/FiltersContext';
import { useServiceData } from '../../hooks/useServiceData';
import { Widget } from '../../components/ui/Widget';
import { fmtInt, fmtPct, Movement, SortHeader, TagPill, useSortToggle, type SortDir } from '../../components/ui/bits';

type Col = 'title' | 'leads' | 'change' | 'calls' | 'organicSessions' | 'conversionRate';
const change = (r: PageLeadsRow) => r.leads - r.previousLeads;

export function LeadsByPageTable({ className }: { className?: string }) {
  const { filters } = useFilters();
  const state = useServiceData(() => pagesService.getLeadsByPage(filters), JSON.stringify(filters));
  const [sort, setSort] = useState<{ col: Col; dir: SortDir }>({ col: 'leads', dir: 'desc' });
  const onSort = useSortToggle<Col>(setSort);

  const rows = useMemo(() => {
    if (!state.data) return [];
    const val = (r: PageLeadsRow) => (sort.col === 'change' ? change(r) : r[sort.col]);
    return [...state.data].sort((a, b) => {
      const x = val(a), y = val(b);
      const c = typeof x === 'string' ? x.localeCompare(y as string) : (x as number) - (y as number);
      return sort.dir === 'asc' ? c : -c;
    });
  }, [state.data, sort]);

  return (
    <Widget
      source={DASHBOARD_SOURCE}
      title="Leads by money page"
      subtitle="Organic Search landings · change vs previous period"
      info="Leads = tracked calls ≥ 60s + form submits from Organic Search landing pages. Click a column to sort."
      state={state}
      isEmpty={(d) => d.length === 0}
      emptyHint="No pages match the selected page and priority tags."
      className={className}
    >
      {() => (
        <div className="relative min-h-[22rem] flex-1">
        <div className="absolute inset-0 overflow-auto px-4 pb-4">
          <table className="w-full min-w-[540px] text-xs">
            <thead className="sticky top-0 z-10 bg-white text-[12px] shadow-[0_2px_0_#c2c6ca]">
              <tr>
                <SortHeader label="Page" col="title" sort={sort} onSort={onSort} align="left" />
                <SortHeader label="Leads" col="leads" sort={sort} onSort={onSort} />
                <SortHeader label="Δ" col="change" sort={sort} onSort={onSort} title="Change in leads vs previous period" />
                <SortHeader label="Calls · Forms" col="calls" sort={sort} onSort={onSort} title="Sort by call leads" />
                <SortHeader label="Sessions" col="organicSessions" sort={sort} onSort={onSort} />
                <SortHeader label="Conv. rate" col="conversionRate" sort={sort} onSort={onSort} title="Leads ÷ organic sessions" />
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.pageId} className="even:bg-zinc-50 odd:bg-zinc-100/70 hover:bg-zinc-200/60">
                  <td className="max-w-[14rem] px-3 py-2.5">
                    <div className="flex items-center gap-1.5">
                      <span className="truncate text-[13px] font-medium text-navy">{r.title}</span>
                      {r.tag !== 'Money' && <TagPill tag={r.tag} />}
                    </div>
                    <div className="truncate text-[11px] text-zinc-500">
                      {r.path}{r.topKeyword && <> · top: {r.topKeyword}</>}
                    </div>
                  </td>
                  <td className="px-3 py-2.5 text-right font-semibold text-navy tabular">{fmtInt(r.leads)}</td>
                  <td className="px-3 py-2.5 text-right"><Movement value={change(r)} /></td>
                  <td className="px-3 py-2.5 text-right text-zinc-700 tabular">{fmtInt(r.calls)}<span className="text-zinc-400"> · </span>{fmtInt(r.forms)}</td>
                  <td className="px-3 py-2.5 text-right text-zinc-700 tabular">{fmtInt(r.organicSessions)}</td>
                  <td className="px-3 py-2.5 text-right text-zinc-700 tabular">{fmtPct(r.conversionRate)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        </div>
      )}
    </Widget>
  );
}
