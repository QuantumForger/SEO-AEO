/**
 * Pages & Content service — money pages, leads, conversions per page.
 * REAL SOURCE (later): GA4 Data API (sessions, key events by landingPagePlusQueryString,
 * channel = Organic Search) + call tracking for call leads. Map to PageLeadsRow.
 */
import type { GlobalFilters, KpiValue, PageLeadsRow, PageOption } from './types';
import { KEYWORDS, PAGES } from './mock/seed';
import { pageDays, rankHistory } from './mock/generators';
import { previousWindow, rangeWindow } from './dates';
import { filterPages } from './filters';
import { simulate } from './simulate';

function sumWindow(pageId: string, w: { startAgo: number; endAgo: number }) {
  const days = pageDays()[pageId];
  const t = { leads: 0, calls: 0, forms: 0, sessions: 0, conversions: 0 };
  for (let i = w.endAgo; i <= w.startAgo && i < days.length; i++) {
    const d = days[i];
    t.leads += d.leads; t.calls += d.calls; t.forms += d.forms; t.sessions += d.sessions; t.conversions += d.conversions;
  }
  return t;
}

export function computeLeadsByPage(f: GlobalFilters): PageLeadsRow[] {
  const w = rangeWindow(f.dateRange);
  const pw = previousWindow(f.dateRange);
  const ranks = rankHistory();
  return filterPages(f).map((p) => {
    const cur = sumWindow(p.id, w);
    const prev = sumWindow(p.id, pw);
    // top keyword = best-ranked keyword mapped to the page (by volume, ranked top 10)
    const kws = KEYWORDS.filter((k) => k.pageId === p.id)
      .map((k) => ({ k, r: ranks[k.id][w.endAgo] ?? 101 }))
      .sort((a, b) => (a.r <= 10 ? -a.k.volume : 0) - (b.r <= 10 ? -b.k.volume : 0) || a.r - b.r);
    return {
      pageId: p.id, path: p.path, title: p.title, type: p.type, tag: p.tag,
      leads: cur.leads, previousLeads: prev.leads, calls: cur.calls, forms: cur.forms,
      organicSessions: cur.sessions,
      conversionRate: cur.sessions ? cur.leads / cur.sessions : 0,
      topKeyword: kws[0]?.k.keyword ?? null,
    };
  });
}

export function computeLeadKpis(f: GlobalFilters): { leads: KpiValue; conversions: KpiValue } {
  const w = rangeWindow(f.dateRange);
  const pw = previousWindow(f.dateRange);
  const pages = filterPages(f);
  let l = 0, pl = 0, c = 0, pc = 0;
  for (const p of pages) {
    const a = sumWindow(p.id, w); const b = sumWindow(p.id, pw);
    l += a.leads; pl += b.leads; c += a.conversions; pc += b.conversions;
  }
  const n = pages.length;
  return {
    leads: { value: l, previous: pl, context: `${n} page${n === 1 ? '' : 's'} in filter`,
      definition: 'Qualified organic leads: tracked calls ≥ 60s + contact/inspection form submits, from Organic Search landings.' },
    conversions: { value: c, previous: pc, context: 'All organic key events',
      definition: 'All organic key events: leads plus click-to-call, direction requests and financing pre-qual starts.' },
  };
}

export function getPageOptions(): Promise<PageOption[]> {
  return simulate('pageOptions', () =>
    PAGES.map((p) => ({
      id: p.id, label: p.title, path: p.path,
      group: p.type === 'service' ? 'Service pages' : p.type === 'location' ? 'Location pages' : 'Supporting pages',
    })),
  );
}

export const pagesService = {
  getPageOptions,
  getLeadsByPage: (f: GlobalFilters) => simulate('leads', () => computeLeadsByPage(f)),
  getLeadKpis: (f: GlobalFilters) => simulate('leadKpis', () => computeLeadKpis(f)),
};
