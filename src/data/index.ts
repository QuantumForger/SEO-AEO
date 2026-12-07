/** Single import surface for the UI. Components import services only from here. */
export * from './types';
export { dashboardService } from './dashboardService';
export { pagesService } from './pagesService';
export { keywordsService } from './keywordsService';
export { rankingsService } from './rankingsService';
export { competitionService } from './competitionService';
export { gapService } from './gapService';
export { technicalLocalService } from './technicalLocalService';
export { aiInsightsService } from './aiInsightsService';
export { presetRange, PRESET_LABEL, shortDate, dateForDaysAgo } from './dates';
