/**
 * Competition service — benchmark domains and their visibility on our tracked keywords.
 * REAL SOURCE (later): DataForSEO SERP API results (all domains per tracked SERP) +
 * DataForSEO Labs competitors/domain endpoints. Full UI arrives in a later step.
 */
import type { CompetitorSnapshot, GlobalFilters } from './types';
import { COMPETITORS } from './mock/seed';
import { rangeWindow } from './dates';
import { filterKeywords } from './filters';
import { featureSeries, rng } from './mock/generators';
import { simulate } from './simulate';

export function computeCompetitorSnapshots(f: GlobalFilters): CompetitorSnapshot[] {
  const { endAgo } = rangeWindow(f.dateRange);
  const kws = filterKeywords(f);
  const series = featureSeries();
  return COMPETITORS.map((c) => {
    const r = rng(`comp:${c.domain}:${endAgo}`);
    const lp = kws.filter((k) => series[`${k.id}:localPack`]?.holder[endAgo] === c.domain).length;
    const lpAvail = kws.filter((k) => series[`${k.id}:localPack`]).length || 1;
    const strength = c.isPrimaryBenchmark ? 0.42 : c.isOptional ? 0.22 : 0.28;
    return {
      domain: c.domain, name: c.name, isPrimaryBenchmark: c.isPrimaryBenchmark, isOptional: c.isOptional,
      top3Share: Math.min(0.9, strength + (r() - 0.5) * 0.08),
      localPackShare: lp / lpAvail,
      aiCitationShare: Math.min(0.9, strength * 0.8 + (r() - 0.5) * 0.06),
      avgRank: Math.round((14 - strength * 18 + r() * 3) * 10) / 10,
    };
  });
}

export const competitionService = {
  getCompetitors: () => simulate('competitors', () => COMPETITORS),
  getCompetitorSnapshots: (f: GlobalFilters) => simulate('competitorSnapshots', () => computeCompetitorSnapshots(f)),
};
