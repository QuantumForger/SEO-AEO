import { useState } from 'react';
import { DASHBOARD_SOURCE } from '../../data/sources';
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis, type TooltipContentProps } from 'recharts';
import type { NameType, ValueType } from 'recharts/types/component/DefaultTooltipContent';
import { AI_ENGINES, AI_ENGINE_LABEL, aiInsightsService, type AiEngine } from '../../data';
import { useFilters } from '../../context/FiltersContext';
import { useServiceData } from '../../hooks/useServiceData';
import { Segmented, SkeletonRows, Widget } from '../../components/ui/Widget';
import { fmtInt } from '../../components/ui/bits';

/**
 * Brand-adjacent categorical palette, fixed per engine (never by rank).
 * Validated with the dataviz palette checker (lightness, chroma, CVD ΔE ≥ 14.5, normal-vision ΔE ≥ 23.8).
 * Pure brand navy/grays fail those checks (they read as gray and blur together), so slot 1 is a
 * navy-derived blue and slot 2 a deeper brand gold. Gold sits below 3:1 on white → the Table view is the relief.
 */
const ENGINE_COLOR: Record<AiEngine, string> = {
  googleAio: '#2F6DB5',
  chatgpt: '#E3A008',
  perplexity: '#139C8A',
  gemini: '#8A63D2',
};

export function AiVisibilityChart({ className }: { className?: string }) {
  const { filters } = useFilters();
  const state = useServiceData(() => aiInsightsService.getAiVisibilityTrend(filters), JSON.stringify(filters));
  const [view, setView] = useState<'chart' | 'table'>('chart');

  const toggle = (
    <Segmented label="View" value={view} onChange={setView} options={[{ value: 'chart', label: 'Chart' }, { value: 'table', label: 'Table' }]} />
  );

  return (
    <Widget
      source={DASHBOARD_SOURCE}
      title="AI Overview & answer-engine citations"
      subtitle={state.data ? `Citations of gcfroofs.com per ${state.data.bucket} · ${state.data.trackedPrompts} tracked prompts` : 'Citations of gcfroofs.com over time'}
      actions={toggle}
      info="Times gcfroofs.com was cited as a source in AI answers for tracked prompts, checked daily per engine."
      state={state}
      isEmpty={(d) => d.trackedPrompts === 0 || d.points.length === 0}
      emptyTitle="No tracked prompts in this filter"
      skeleton={<div className="h-72"><SkeletonRows rows={8} /></div>}
      className={className}
    >
      {(d) => {
        const totals = AI_ENGINES.map((e) => ({ e, total: d.points.reduce((a, p) => a + p[e], 0) }));
        return (
          <div className="px-5 pb-4">
            <ul className="mb-3 flex flex-wrap gap-x-6 gap-y-1.5 text-[13px]" aria-label="Legend">
              {totals.map(({ e, total }) => (
                <li key={e} className="inline-flex items-center gap-1.5 text-zinc-700">
                  <span className="h-3.5 w-3.5" style={{ background: ENGINE_COLOR[e] }} aria-hidden />
                  {AI_ENGINE_LABEL[e]} <span className="font-semibold text-navy tabular">{fmtInt(total)}</span>
                </li>
              ))}
            </ul>
            {view === 'chart' ? (
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={d.points} margin={{ top: 8, right: 12, bottom: 0, left: -12 }}>
                    <CartesianGrid vertical={false} stroke="#e7e8ea" />
                    <XAxis dataKey="label" tickLine={false} axisLine={{ stroke: '#c2c6ca' }} tick={{ fontSize: 11, fill: '#4a5560', fontFamily: 'IBM Plex Sans' }} minTickGap={24} />
                    <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: '#4a5560', fontFamily: 'IBM Plex Sans' }} width={40} />
                    <Tooltip content={ChartTooltip} cursor={{ stroke: '#868e95', strokeDasharray: '3 3' }} />
                    {AI_ENGINES.map((e) => (
                      <Line key={e} type="linear" dataKey={e} name={AI_ENGINE_LABEL[e]} stroke={ENGINE_COLOR[e]} strokeWidth={2}
                        dot={false} activeDot={{ r: 4.5, strokeWidth: 2, stroke: '#fff' }} isAnimationActive={false} />
                    ))}
                  </LineChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="max-h-64 overflow-auto">
                <table className="w-full text-xs">
                  <thead className="sticky top-0 bg-white text-zinc-500">
                    <tr>
                      <th className="px-2 py-1.5 text-left font-medium">{d.bucket === 'week' ? 'Week of' : 'Day'}</th>
                      {AI_ENGINES.map((e) => <th key={e} className="px-2 py-1.5 text-right font-medium">{AI_ENGINE_LABEL[e]}</th>)}
                    </tr>
                  </thead>
                  <tbody className="tabular">
                    {d.points.map((p) => (
                      <tr key={p.date} className="odd:bg-zinc-100/70">
                        <td className="px-2 py-1.5 text-zinc-700">{p.label}</td>
                        {AI_ENGINES.map((e) => <td key={e} className="px-2 py-1.5 text-right text-zinc-800">{p[e]}</td>)}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        );
      }}
    </Widget>
  );
}

function ChartTooltip({ active, payload, label }: TooltipContentProps<ValueType, NameType>) {
  if (!active || !payload?.length) return null;
  return (
    <div className="border-t-2 border-gold bg-navy px-3 py-2 text-xs text-white shadow-lg">
      <p className="mb-1 font-display uppercase tracking-[0.08em] text-gold">{label}</p>
      {payload.map((p) => (
        <p key={String(p.dataKey)} className="flex items-center justify-between gap-4 text-zinc-200">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2" style={{ background: p.color }} aria-hidden />{p.name}
          </span>
          <span className="font-semibold text-white tabular">{p.value}</span>
        </p>
      ))}
    </div>
  );
}
