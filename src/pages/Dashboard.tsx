import { CalendarRange, FlaskConical } from 'lucide-react';
import { DASHBOARD_SOURCE } from '../data/sources';
import { useFilters } from '../context/FiltersContext';
import { PageHeader } from '../components/layout/PageHeader';
import { PRESET_LABEL, shortDate } from '../data';
import { KpiCards } from './dashboard/KpiCards';
import { LeadsByPageTable } from './dashboard/LeadsByPageTable';
import { OpportunitiesAlerts } from './dashboard/OpportunitiesAlerts';
import { RankMovement } from './dashboard/RankMovement';
import { SerpFeatures } from './dashboard/SerpFeatures';
import { AiVisibilityChart } from './dashboard/AiVisibilityChart';

export function Dashboard() {
  const { filters } = useFilters();
  const { dateRange } = filters;
  return (
    <div className="mx-auto max-w-[1440px] space-y-5">
      <PageHeader
        section="Dashboard"
        title="SEO & AI Dashboard"
        right={
          <p className="inline-flex items-center gap-2 font-display text-[12px] uppercase tracking-[0.1em] text-zinc-600">
            <CalendarRange className="h-4 w-4 text-zinc-500" aria-hidden />
            {PRESET_LABEL[dateRange.preset]} · {shortDate(dateRange.from)} – {shortDate(dateRange.to)}
          </p>
        }
      />
      {DASHBOARD_SOURCE === 'sample' && (
        <div role="note" data-testid="sample-banner" className="flex items-start gap-3 border-l-4 border-gold bg-navy px-4 py-3 text-sm text-white">
          <FlaskConical className="mt-0.5 h-5 w-5 shrink-0 text-gold" aria-hidden />
          <p>
            <strong className="font-display uppercase tracking-[0.08em] text-gold">Sample data: nothing on this page is real yet.</strong>{' '}
            These numbers were made up to design the layout. They are not from gcfroofs.com, Google, or DataForSEO.
            Each box will switch to a green source label once it reads real data. Real Google Ads keyword volumes are on the Keywords page.
          </p>
        </div>
      )}
      <KpiCards />
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <LeadsByPageTable className="xl:col-span-7" />
        <OpportunitiesAlerts className="xl:col-span-5" />
        <RankMovement className="xl:col-span-7" />
        <SerpFeatures className="xl:col-span-5" />
        <AiVisibilityChart className="xl:col-span-12" />
      </div>
    </div>
  );
}
