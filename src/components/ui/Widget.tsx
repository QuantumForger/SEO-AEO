import type { ReactNode } from 'react';
import { AlertTriangle, Inbox, RotateCw } from 'lucide-react';
import type { ServiceState } from '../../hooks/useServiceData';
import type { DataSource } from '../../data/sources';
import { SourceTag } from './SourceTag';

interface Props<T> {
  title: string;
  /** Required: where this widget's numbers come from (shown as a label). */
  source: DataSource;
  subtitle?: ReactNode;
  /** definition shown in the gold info badge next to the title */
  info?: string;
  actions?: ReactNode;
  state: ServiceState<T> & { retry: () => void };
  isEmpty?: (data: T) => boolean;
  emptyTitle?: string;
  emptyHint?: string;
  skeleton?: ReactNode;
  className?: string;
  children: (data: T) => ReactNode;
}

/** Brand card (gold top rule) that renders loading / error / empty / data states for a service call. */
export function Widget<T>({ title, source, subtitle, info, actions, state, isEmpty, emptyTitle, emptyHint, skeleton, className = '', children }: Props<T>) {
  const { status, data } = state;
  let body: ReactNode;
  if (status === 'error') body = <ErrorState message={state.error.message} onRetry={state.retry} />;
  else if (data == null) body = skeleton ?? <SkeletonRows />;
  else if (isEmpty?.(data)) body = <EmptyState title={emptyTitle} hint={emptyHint} />;
  else body = children(data);

  const refreshing = status === 'loading' && data != null;
  return (
    <section className={`flex min-w-0 flex-col border-t-[3px] border-gold bg-white shadow-[0_1px_2px_rgba(13,28,43,0.08)] ${className}`} aria-busy={status === 'loading'}>
      <header className="flex flex-wrap items-start justify-between gap-3 px-5 pb-3 pt-4">
        <div className="min-w-0">
          <h2 className="flex items-center gap-2 font-display text-[18px] text-navy">
            {title}
            {info && <InfoBadge text={info} />}
          </h2>
          {subtitle && <p className="mt-0.5 text-xs text-zinc-500">{subtitle}</p>}
          <div className="mt-1.5"><SourceTag source={source} /></div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {refreshing && <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-gold" aria-label="Refreshing" />}
          {actions}
        </div>
      </header>
      <div className={`flex min-h-0 flex-1 flex-col transition-opacity ${refreshing ? 'opacity-60' : ''}`}>{body}</div>
    </section>
  );
}

export function InfoBadge({ text }: { text: string }) {
  return (
    <span title={text} aria-label={text} role="img"
      className="inline-flex h-[18px] w-[18px] cursor-help items-center justify-center rounded-full bg-gold font-sans text-[11px] font-semibold leading-none text-navy">
      i
    </span>
  );
}

/** Navy segmented buttons (KEYWORDS / LANDINGPAGE style). */
export function Segmented<V extends string>({ options, value, onChange, label, role = 'group' }: {
  options: { value: V; label: ReactNode }[]; value: V; onChange: (v: V) => void; label: string; role?: 'group' | 'tablist';
}) {
  return (
    <div className="inline-flex gap-1" role={role} aria-label={label}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <button key={o.value} onClick={() => onChange(o.value)}
            {...(role === 'tablist' ? { role: 'tab', 'aria-selected': on } : { 'aria-pressed': on })}
            className={`h-8 border px-3 font-display text-[11px] uppercase tracking-[0.1em] transition-colors ${
              on ? 'border-navy bg-navy text-white' : 'border-zinc-300 bg-white text-navy hover:border-navy'}`}>
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

export function SkeletonRows({ rows = 6 }: { rows?: number }) {
  return (
    <div className="space-y-2.5 px-5 py-4" role="status" aria-label="Loading">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="h-4 animate-pulse bg-zinc-100" style={{ width: `${92 - ((i * 13) % 35)}%` }} />
      ))}
    </div>
  );
}

export function EmptyState({ title = 'No data for these filters', hint = 'Try widening the date range, choosing “All pages”, or enabling more priority tags.' }: { title?: string; hint?: string }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-10 text-center">
      <Inbox className="h-5 w-5 text-zinc-400" aria-hidden />
      <p className="mt-2 text-sm font-medium text-zinc-700">{title}</p>
      <p className="mt-1 max-w-sm text-xs text-zinc-500">{hint}</p>
    </div>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-10 text-center" role="alert">
      <AlertTriangle className="h-5 w-5 text-bad" aria-hidden />
      <p className="mt-2 text-sm font-medium text-zinc-800">Couldn’t load this widget</p>
      <p className="mt-1 max-w-sm text-xs text-zinc-500">{message}</p>
      <button onClick={onRetry} className="mt-3 inline-flex h-8 items-center gap-1.5 bg-navy px-3 font-display text-[11px] uppercase tracking-[0.1em] text-white hover:bg-navy-panel">
        <RotateCw className="h-3.5 w-3.5" /> Retry
      </button>
    </div>
  );
}
