/**
 * Gap Analysis service — city × service combinations where competitors outrank us
 * or where we have no dedicated money page.
 * REAL SOURCE (later): DataForSEO Labs (ranked keywords / domain intersection) joined with our page inventory.
 */
import type { ContentGap, GlobalFilters } from './types';
import { CITIES_WITHOUT_PAGE } from './mock/seed';
import { rankHistory, rng } from './mock/generators';
import { rangeWindow } from './dates';
import { filterKeywords } from './filters';
import { simulate } from './simulate';

export function computeContentGaps(f: GlobalFilters): ContentGap[] {
  const { endAgo } = rangeWindow(f.dateRange);
  const ranks = rankHistory();
  return filterKeywords(f)
    .filter((k) => k.city && CITIES_WITHOUT_PAGE.includes(k.city))
    .map((k) => {
      const r = rng(`gap:${k.id}`);
      const comps = ['southeastroofing.llc', 'watkinsconstructioninc.com', 'expertroofing.us', 'strengthroofingandsiding.com'];
      return {
        id: `gap:${k.id}`, city: k.city!, service: k.keyword.replace(/ (ms|mississippi)$/, '').replace(k.city!.toLowerCase(), '').trim(),
        keyword: k.keyword, volume: k.volume, ourRank: ranks[k.id][endAgo],
        bestCompetitor: comps[Math.floor(r() * comps.length)], bestCompetitorRank: 1 + Math.floor(r() * 3),
        hasDedicatedPage: false,
      };
    });
}

export const gapService = {
  getContentGaps: (f: GlobalFilters) => simulate('gaps', () => computeContentGaps(f)),
};
