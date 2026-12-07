/** Applies the global filters to mock entities. Real adapters can reuse this or push filters into API queries. */
import type { GlobalFilters, SitePage } from './types';
import { KEYWORDS, PAGES, type KeywordSeed } from './mock/seed';

export function filterPages(f: GlobalFilters): SitePage[] {
  return PAGES.filter((p) => f.tags.includes(p.tag) && (f.pageId === 'all' || p.id === f.pageId));
}
export function filterKeywords(f: GlobalFilters): KeywordSeed[] {
  return KEYWORDS.filter((k) => f.tags.includes(k.tag) && (f.pageId === 'all' || k.pageId === f.pageId));
}
export function pageById(id: string): SitePage | undefined {
  return PAGES.find((p) => p.id === id);
}
