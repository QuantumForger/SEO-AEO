import { BarChart3, FileText, GitCompareArrows, KeyRound, LayoutDashboard, MapPin, Sparkles, Swords, type LucideIcon } from 'lucide-react';

export interface NavItem {
  path: string;
  label: string;
  icon: LucideIcon;
  /** service(s) in /src/data that will power the section */
  services: string[];
}

export const NAV: NavItem[] = [
  { path: '/', label: 'Dashboard', icon: LayoutDashboard, services: ['dashboardService'] },
  { path: '/keywords', label: 'Keywords', icon: KeyRound, services: ['keywordsService'] },
  { path: '/pages-content', label: 'Pages & Content', icon: FileText, services: ['pagesService'] },
  { path: '/serp-rankings', label: 'SERP & Rankings', icon: BarChart3, services: ['rankingsService'] },
  { path: '/competition', label: 'Competition', icon: Swords, services: ['competitionService'] },
  { path: '/gap-analysis', label: 'Gap Analysis', icon: GitCompareArrows, services: ['gapService'] },
  { path: '/technical-local', label: 'Technical & Local', icon: MapPin, services: ['technicalLocalService'] },
  { path: '/reports-ai-insights', label: 'Reports & AI Insights', icon: Sparkles, services: ['aiInsightsService'] },
];
