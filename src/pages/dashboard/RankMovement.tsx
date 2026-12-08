import { useMemo, useState } from 'react';
import { DASHBOARD_SOURCE } from '../../data/sources';
import { rankingsService, shortDate, type RankMovementRow } from '../../data';
import { useFilters } from '../../context/FiltersContext';
import { useServiceData } from '../../hooks/useServiceData';
import { Widget } from '../../components/ui/Widget';
import { Movement, SortHeader, TagPill, useSortToggle, type SortDir } from '../../components/ui/bits';

type Col = 'keyword' | 'volume' | 'rank' | 'change7d' | 'change30d';

export function RankMovement({ className }: { className?: string }) {
  const { filters } = useFilters();
  const state = useServiceData(() => rankingsService.getRankMovement(filters), JSON.stringify(filters));
  const [sort, setSort] = useState<{ col: Col; dir: SortDir }>({ col: 'change7d', dir: 'asc' });
  const onSort = useSortToggle<Col>(setSort);

  const rows = useMemo(() => {
    if (!state.data) return [];
    const val = (r: RankMovementRow): number | string => {
      if (sort.col === 'keyword') return r.keyword;
      const v = r[sort.col];
      return v ?? (sort.col === 'rank' ? 101 : 0);
    };
    return [...state.data].sort((a, b) => {
      const x = val(a), y = val(b);
      const c = typeof x === 'string' ? x.localeCompare(y as string) : (x as number) - (y as number);
      return sort.dir === 'asc' ? c : -c;
    });
  }, [state.data, sort]);

  return (
    <Widget
      source={DASHBOARD_SOURCE}
      title="Rank movement · priority keywords"
      info="Localized Google organic position. 7d / 30d = positions gained (▲) or lost (▼) up to the last day of the range."
      subtitle={<>Google position on {shortDate(filters.dateRange.to)} · ▲ = moved up</>}
      state={state}
      isEmpty={(d) => d.length === 0}
      emptyTitle="No priority keywords in this filter"
      className={className}
    >
      {() => (
        <div className="relative min-h-[22rem] flex-1">
        <div className="absolute inset-0 overflow-auto px-4 pb-4">
          <table className="w-full min-w-[500px] text-xs">
            <thead className="sticky top-0 z-10 bg-white text-[12px] shadow-[0_2px_0_#c2c6ca]">
              <tr>
                <SortHeader label="Keyword" col="keyword" sort={sort} onSort={onSort} align="left" />
                <SortHeader label="Vol." col="volume" sort={sort} onSort={onSort} title="Est. monthly searches" />
                <SortHeader label="Rank" col="rank" sort={sort} onSort={onSort} />
                <SortHeader label="7d" col="change7d" sort={sort} onSort={onSort} title="Positions gained in 7 days" />
                <SortHeader label="30d" col="change30d" sort={sort} onSort={onSort} title="Positions gained in 30 days" />
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.keywordId} className="even:bg-zinc-50 odd:bg-zinc-100/70 hover:bg-zinc-200/60">
                  <td className="max-w-[16rem] px-3 py-2.5">
                    <div className="flex items-center gap-1.5">
                      <span className="truncate text-[13px] font-medium text-navy">{r.keyword}</span>
                      {r.tag !== 'Money' && <TagPill tag={r.tag} />}
                    </div>
                    <div className="truncate text-[11px] text-zinc-500">{r.pagePath}</div>
                  </td>
                  <td className="px-3 py-2.5 text-right text-zinc-600 tabular">{r.volume}</td>
                  <td className="px-3 py-2.5 text-right font-semibold text-navy tabular">{r.rank ?? '>100'}</td>
                  <td className="px-3 py-2.5 text-right"><Movement value={r.change7d} /></td>
                  <td className="px-3 py-2.5 text-right"><Movement value={r.change30d} /></td>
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
