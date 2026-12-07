/**
 * SERP & Rankings service — rank history and SERP feature ownership.
 * REAL SOURCE (later): DataForSEO SERP API (Google organic + local pack + AI Overview items,
 * localized to each city) on a daily schedule; GSC average position as a cross-check.
 */
import {
  SERP_FEATURES, type GlobalFilters, type KpiValue, type RankMovementRow, type SerpFeatureEvent,
  type SerpFeatureReport,
} from './types';
import { featureSeries, rankHistory } from './mock/generators';
import { dateForDaysAgo, rangeWindow } from './dates';
import { filterKeywords, pageById } from './filters';
import { simulate } from './simulate';

const diff = (older: number | null, newer: number | null) =>
  older == null || newer == null ? null : older - newer; // positive = moved up

export function computeRankMovement(f: GlobalFilters): RankMovementRow[] {
  const { endAgo } = rangeWindow(f.dateRange);
  const ranks = rankHistory();
  return filterKeywords(f)
    .filter((k) => k.isPriority)
    .map((k) => {
      const h = ranks[k.id];
      const rank = h[endAgo];
      return {
        keywordId: k.id, keyword: k.keyword, tag: k.tag, volume: k.volume,
        pagePath: pageById(k.pageId)?.path ?? '',
        rank, change7d: diff(h[endAgo + 7] ?? null, rank), change30d: diff(h[endAgo + 30] ?? null, rank),
      };
    });
}

export function computeAvgPriorityRank(f: GlobalFilters): KpiValue {
  const w = rangeWindow(f.dateRange);
  const ranks = rankHistory();
  const kws = filterKeywords(f).filter((k) => k.isPriority);
  const avg = (i: number) => {
    const vals = kws.map((k) => ranks[k.id][i]).filter((r): r is number => r != null);
    return vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : 0;
  };
  return {
    value: avg(w.endAgo), previous: avg(w.endAgo + w.length), lowerIsBetter: true,
    context: `${kws.length} priority keyword${kws.length === 1 ? '' : 's'}`,
    definition: 'Mean Google organic position (localized) of priority keywords on the last day of the range. Lower is better.',
  };
}

export function computeSerpFeatureReport(f: GlobalFilters): SerpFeatureReport {
  const w = rangeWindow(f.dateRange);
  const series = featureSeries();
  const kws = filterKeywords(f);
  const events: SerpFeatureEvent[] = [];
  const summary = SERP_FEATURES.map((feature) => {
    let wins = 0, losses = 0, held = 0, available = 0;
    for (const k of kws) {
      const s = series[`${k.id}:${feature}`];
      if (!s) continue;
      available++;
      if (s.owned[w.endAgo]) held++;
      for (let i = w.startAgo; i >= w.endAgo; i--) {
        const before = s.owned[i + 1];
        const now = s.owned[i];
        if (before === undefined || before === now) continue;
        const type = now ? 'win' : 'loss';
        if (now) wins++; else losses++;
        events.push({
          id: `${k.id}:${feature}:${i}`, date: dateForDaysAgo(i), feature, type, keywordId: k.id, keyword: k.keyword,
          competitor: now ? s.holder[i + 1] : s.holder[i],
        });
      }
    }
    return { feature, wins, losses, held, available };
  });
  events.sort((a, b) => b.date.localeCompare(a.date));
  return { summary, events };
}

export const rankingsService = {
  getRankMovement: (f: GlobalFilters) => simulate('rankMovement', () => computeRankMovement(f)),
  getAvgPriorityRank: (f: GlobalFilters) => simulate('avgRank', () => computeAvgPriorityRank(f)),
  getSerpFeatureReport: (f: GlobalFilters) => simulate('serpFeatures', () => computeSerpFeatureReport(f)),
};
