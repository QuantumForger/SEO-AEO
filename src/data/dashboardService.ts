/**
 * Dashboard service — composes the KPI row from the section services.
 * Stays the same when sections move to real APIs: just swap the compute calls for the real ones.
 */
import type { DashboardKpis, GlobalFilters } from './types';
import { computeLeadKpis } from './pagesService';
import { computeAvgPriorityRank } from './rankingsService';
import { computeAiCitationKpi } from './aiInsightsService';
import { simulate } from './simulate';

export const dashboardService = {
  getKpis: (f: GlobalFilters) =>
    simulate<DashboardKpis>('kpis', () => {
      const { leads, conversions } = computeLeadKpis(f);
      return {
        organicLeads: leads,
        organicConversions: conversions,
        avgPriorityRank: computeAvgPriorityRank(f),
        aiCitations: computeAiCitationKpi(f),
      };
    }),
};
