import { useState } from 'react';
import { DASHBOARD_SOURCE } from '../../data/sources';
import { Link } from 'react-router-dom';
import { ArrowRight, Crosshair } from 'lucide-react';
import { aiInsightsService, type Insight } from '../../data';
import { useFilters } from '../../context/FiltersContext';
import { useServiceData } from '../../hooks/useServiceData';
import { EmptyState, Segmented, Widget } from '../../components/ui/Widget';
import { SeverityBadge } from '../../components/ui/bits';

export function OpportunitiesAlerts({ className }: { className?: string }) {
  const { filters } = useFilters();
  const state = useServiceData(() => aiInsightsService.getInsights(filters), JSON.stringify(filters));
  const [tab, setTab] = useState<'opportunities' | 'alerts'>('opportunities');

  const data = state.data;
  const tabs = data && (
    <Segmented role="tablist" label="Show" value={tab} onChange={setTab}
      options={(['opportunities', 'alerts'] as const).map((t) => ({ value: t, label: <>{t} <span className="opacity-60 tabular">{data[t].length}</span></> }))} />
  );

  return (
    <Widget
      source={DASHBOARD_SOURCE}
      title="Top 5 opportunities & alerts"
      subtitle="Ranked by estimated leads / month"
      info="Rules over rankings, SERP features, AI citations, leads and technical checks. Lead estimates use assumed CTR and click-to-lead rates."
      actions={tabs}
      state={state}
      isEmpty={(d) => d.opportunities.length + d.alerts.length === 0}
      emptyTitle="Nothing flagged for this filter"
      className={className}
    >
      {(d) =>
        d[tab].length === 0 ? (
          <EmptyState title={`No ${tab} for this filter`} />
        ) : (
          <ol className="space-y-1.5 px-5 pb-5">
            {d[tab].map((i, n) => <InsightRow key={i.id} insight={i} n={n + 1} />)}
          </ol>
        )
      }
    </Widget>
  );
}

function InsightRow({ insight: i, n }: { insight: Insight; n: number }) {
  const href = `${i.section}?${new URLSearchParams({ ...i.params, from: 'dashboard' }).toString()}`;
  const alert = i.kind === 'alert';
  return (
    <li className="flex items-center gap-3 bg-zinc-100/70 py-2.5 pl-2.5 pr-3">
      <span className={`flex h-8 w-8 shrink-0 items-center justify-center ${alert ? 'bg-gold text-navy' : 'bg-navy text-gold'}`}
        aria-label={alert ? `Alert ${n}` : `Opportunity ${n}`}>
        {alert ? <span className="font-display text-lg font-bold leading-none">!</span> : <Crosshair className="h-4 w-4" />}
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[13px] font-medium leading-snug text-navy">{i.title}</p>
        <p className="mt-0.5 text-[11px] leading-snug text-zinc-500">{i.detail}</p>
        <div className="mt-1 flex flex-wrap items-center gap-1.5">
          <SeverityBadge severity={i.severity} />
          <span className="text-[11px] font-medium text-zinc-600 tabular">
            {alert ? '−' : '+'}{i.estLeadsPerMonth} leads/mo {alert ? 'at risk' : 'est.'}
          </span>
        </div>
      </div>
      <Link to={href} title={i.actionLabel} aria-label={`${i.actionLabel}: ${i.title}`}
        className="inline-flex h-8 shrink-0 items-center gap-1.5 bg-navy px-2.5 font-display text-[10px] uppercase tracking-[0.1em] text-white hover:bg-navy-panel">
        <span className="hidden sm:inline">{i.actionLabel.replace(/^Open (in )?/, '')}</span><span className="sm:hidden">Open</span>
        <ArrowRight className="h-3 w-3 text-gold" aria-hidden />
      </Link>
    </li>
  );
}
