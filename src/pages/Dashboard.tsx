import { CalendarRange } from 'lucide-react';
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
