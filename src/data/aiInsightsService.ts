/**
 * Reports & AI Insights service — AI answer-engine visibility and the
 * prioritized opportunity/alert feed.
 * REAL SOURCE (later): AI Overview presence/citations from DataForSEO SERP API (ai_overview item
 * references); LLM answer tracking (ChatGPT / Perplexity / Gemini) from an LLM-mentions provider or
 * your own scheduled prompt runs. Insights are rules over the other services and can stay as-is.
 */
import {
  AI_ENGINES, SERP_FEATURE_LABEL, type AiVisibilityPoint, type AiVisibilityTrend, type GlobalFilters,
  type Insight, type InsightsReport, type KpiValue, type InsightSeverity,
} from './types';
import { CITIES_WITHOUT_PAGE } from './mock/seed';
import { aiCitations, featureSeries, rankHistory } from './mock/generators';
import { dateForDaysAgo, rangeWindow, shortDate } from './dates';
import { filterKeywords, pageById } from './filters';
import { computeLeadsByPage } from './pagesService';
import { computeSerpFeatureReport } from './rankingsService';
import { computeTechnicalIssues } from './technicalLocalService';
import { simulate } from './simulate';

// ───────────── AI visibility ─────────────
function countCitations(f: GlobalFilters, startAgo: number, endAgo: number) {
  const data = aiCitations();
  const kws = filterKeywords(f);
  const totals = { googleAio: 0, chatgpt: 0, perplexity: 0, gemini: 0 };
  for (const k of kws) for (const e of AI_ENGINES) {
    const arr = data[k.id][e];
    for (let i = endAgo; i <= startAgo && i < arr.length; i++) if (arr[i]) totals[e]++;
  }
  return totals;
}

export function computeAiTrend(f: GlobalFilters): AiVisibilityTrend {
  const w = rangeWindow(f.dateRange);
  const bucketSize = w.length <= 31 ? 1 : 7;
  const points: AiVisibilityPoint[] = [];
  // buckets end at the range end; the oldest bucket may be partial
  for (let end = w.endAgo; end <= w.startAgo; end += bucketSize) {
    const start = Math.min(end + bucketSize - 1, w.startAgo);
    const date = dateForDaysAgo(start);
    points.unshift({ date, label: shortDate(date), ...countCitations(f, start, end) });
  }
  return { bucket: bucketSize === 1 ? 'day' : 'week', points, trackedPrompts: filterKeywords(f).length };
}

export function computeAiCitationKpi(f: GlobalFilters): KpiValue {
  const w = rangeWindow(f.dateRange);
  const sum = (t: Record<string, number>) => Object.values(t).reduce((a, b) => a + b, 0);
  const n = filterKeywords(f).length;
  return {
    value: sum(countCitations(f, w.startAgo, w.endAgo)),
    previous: sum(countCitations(f, w.startAgo + w.length, w.endAgo + w.length)),
    context: `${n} tracked prompt${n === 1 ? '' : 's'} × 4 engines`,
    definition: 'Times gcfroofs.com was cited as a source in an AI answer (Google AI Overviews, ChatGPT Search, Perplexity, Gemini), daily checks.',
  };
}

// ───────────── Opportunities & alerts ─────────────
/** Assumed local-SERP CTR curve by organic position (mock model, tune with your GSC data). */
const CTR = [0, 0.28, 0.16, 0.11, 0.08, 0.06, 0.05, 0.04, 0.035, 0.03, 0.025];
const ctr = (rank: number | null) => (rank == null ? 0 : rank <= 10 ? CTR[rank] : rank <= 20 ? 0.01 : 0.003);
/** Assumed click → lead rate by tag. */
const LEAD_RATE = { Money: 0.06, Supporting: 0.02, Research: 0.01 } as const;
const severity = (leads: number): InsightSeverity => (leads >= 2 ? 'high' : leads >= 0.8 ? 'medium' : 'low');
const round1 = (n: number) => Math.round(n * 10) / 10;

export function computeInsights(f: GlobalFilters): InsightsReport {
  const w = rangeWindow(f.dateRange);
  const ranks = rankHistory();
  const feats = featureSeries();
  const kws = filterKeywords(f);
  const opps: Insight[] = [];
  const alerts: Insight[] = [];

  for (const k of kws) {
    const rank = ranks[k.id][w.endAgo];
    const lr = LEAD_RATE[k.tag];
    // Striking distance
    if (rank != null && rank >= 4 && rank <= 20 && (k.isPriority || k.tag === 'Money')) {
      const gain = k.volume * (ctr(3) - ctr(rank)) * lr;
      if (gain >= 0.25) opps.push({
        id: `sd:${k.id}`, kind: 'opportunity', severity: severity(gain), estLeadsPerMonth: round1(gain),
        title: `Push "${k.keyword}" from #${rank} into the top 3`,
        detail: `${k.volume}/mo searches. Strengthen ${pageById(k.pageId)?.path} (internal links, local proof, FAQs).`,
        section: '/keywords', params: { keyword: k.id }, actionLabel: 'Open in Keywords',
      });
    }
    // AI Overview shows but we are not cited
    const aio = feats[`${k.id}:aiOverview`];
    if (aio && !aio.owned[w.endAgo]) {
      const gain = k.volume * 0.05 * lr * 2;
      opps.push({
        id: `aio:${k.id}`, kind: 'opportunity', severity: severity(gain), estLeadsPerMonth: round1(gain),
        title: `Get cited in the AI Overview for "${k.keyword}"`,
        detail: `${aio.holder[w.endAgo] ?? 'A competitor'} is cited instead. Add a direct 40–60 word answer + source-worthy specifics.`,
        section: '/reports-ai-insights', params: { keyword: k.id, engine: 'googleAio' }, actionLabel: 'Open AI Insights',
      });
    }
    // Rank drop alert (7d)
    const before = ranks[k.id][w.endAgo + 7];
    if (rank != null && before != null && rank - before >= 3) {
      const loss = Math.max(0.2, k.volume * (ctr(before) - ctr(rank)) * lr);
      alerts.push({
        id: `drop:${k.id}`, kind: 'alert', severity: severity(loss), estLeadsPerMonth: round1(loss),
        title: `"${k.keyword}" dropped #${before} → #${rank} in 7 days`,
        detail: `Ranking page ${pageById(k.pageId)?.path}. Check recent edits, competitor changes and indexing.`,
        section: '/serp-rankings', params: { keyword: k.id, window: '7d' }, actionLabel: 'Open SERP & Rankings',
      });
    }
  }

  // Missing location pages (cities without a dedicated page)
  for (const city of CITIES_WITHOUT_PAGE) {
    const cityKws = kws.filter((k) => k.city === city && k.tag === 'Money');
    if (!cityKws.length) continue;
    const gain = cityKws.reduce((a, k) => a + k.volume * Math.max(0, ctr(2) - ctr(ranks[k.id][w.endAgo])) * LEAD_RATE.Money, 0) + 0.3;
    opps.push({
      id: `gap:${city}`, kind: 'opportunity', severity: severity(gain), estLeadsPerMonth: round1(gain),
      title: `Build a ${city}, MS location page`,
      detail: `${cityKws.length} money keyword${cityKws.length > 1 ? 's' : ''} for ${city} currently rank with a non-local page.`,
      section: '/gap-analysis', params: { city }, actionLabel: 'Open Gap Analysis',
    });
  }

  // SERP feature losses in range (latest per keyword+feature)
  const seen = new Set<string>();
  for (const e of computeSerpFeatureReport(f).events) {
    const key = `${e.keywordId}:${e.feature}`;
    if (seen.has(key)) continue;
    seen.add(key);
    if (e.type !== 'loss') continue;
    if (feats[key].owned[w.endAgo]) continue; // already recovered
    const k = kws.find((x) => x.id === e.keywordId)!;
    const loss = k.volume * (e.feature === 'localPack' ? 0.12 : 0.04) * LEAD_RATE[k.tag];
    if (loss < 0.15) continue;
    alerts.push({
      id: `feat:${key}`, kind: 'alert', severity: severity(loss), estLeadsPerMonth: round1(loss),
      title: `Lost ${SERP_FEATURE_LABEL[e.feature]} for "${k.keyword}"${e.competitor ? ` to ${e.competitor}` : ''}`,
      detail: `Lost on ${shortDate(e.date)}. ${e.feature === 'localPack' ? 'Review GBP proximity signals, reviews and categories.' : 'Compare the winning answer format.'}`,
      section: e.competitor ? '/competition' : '/serp-rankings',
      params: e.competitor ? { domain: e.competitor, keyword: k.id } : { keyword: k.id, feature: e.feature },
      actionLabel: e.competitor ? 'Open Competition' : 'Open SERP & Rankings',
    });
  }

  // Lead decline on pages
  for (const row of computeLeadsByPage(f)) {
    // flag only declines that are large AND beyond normal Poisson noise for small counts
    const drop = row.previousLeads - row.leads;
    if (row.previousLeads >= 6 && row.leads <= row.previousLeads * 0.65 && drop > 2.5 * Math.sqrt(row.previousLeads)) {
      const perMonth = ((row.previousLeads - row.leads) / w.length) * 30;
      alerts.push({
        id: `leads:${row.pageId}`, kind: 'alert', severity: severity(perMonth), estLeadsPerMonth: round1(perMonth),
        title: `Leads down ${Math.round((1 - row.leads / row.previousLeads) * 100)}% on ${row.path}`,
        detail: `${row.leads} vs ${row.previousLeads} in the previous period.`,
        section: '/pages-content', params: { page: row.pageId }, actionLabel: 'Open Pages & Content',
      });
    }
  }

  // Technical / local issues
  for (const t of computeTechnicalIssues(f)) {
    if (t.severity === 'low') continue;
    alerts.push({
      id: `tech:${t.id}`, kind: 'alert', severity: t.severity, estLeadsPerMonth: t.estLeadsAtRisk,
      title: t.title, detail: t.detail, section: '/technical-local', params: { issue: t.id }, actionLabel: 'Open Technical & Local',
    });
  }

  const rank = (a: Insight, b: Insight) => b.estLeadsPerMonth - a.estLeadsPerMonth;
  return { opportunities: opps.sort(rank).slice(0, 5), alerts: alerts.sort(rank).slice(0, 5) };
}

export const aiInsightsService = {
  getAiVisibilityTrend: (f: GlobalFilters) => simulate('aiTrend', () => computeAiTrend(f)),
  getAiCitationKpi: (f: GlobalFilters) => simulate('aiKpi', () => computeAiCitationKpi(f)),
  getInsights: (f: GlobalFilters) => simulate('insights', () => computeInsights(f)),
};
