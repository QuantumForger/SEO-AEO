/**
 * Keywords service — tracked keyword universe with tags, volume and target page.
 * REAL SOURCE (later): your keyword list (sheet/DB) + DataForSEO Keywords Data API for volume,
 * Google Search Console for queries actually driving impressions.
 */
import type { GlobalFilters, KeywordRow } from './types';
import { rankHistory } from './mock/generators';
import { rangeWindow } from './dates';
import { filterKeywords, pageById } from './filters';
import { simulate } from './simulate';

export function computeKeywords(f: GlobalFilters): KeywordRow[] {
  const w = rangeWindow(f.dateRange);
  const ranks = rankHistory();
  return filterKeywords(f).map(({ targetRank: _t, momentum: _m, ...k }) => ({
    ...k,
    pagePath: pageById(k.pageId)?.path ?? '',
    rank: ranks[k.id][w.endAgo],
  }));
}

export const keywordsService = {
  getKeywords: (f: GlobalFilters) => simulate('keywords', () => computeKeywords(f)),
};
