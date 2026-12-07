import type { ReactNode } from 'react';

/** Breadcrumb + display title, as in the reference layout. */
export function PageHeader({ section, title, right }: { section: string; title: string; right?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div>
        <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-[13px] text-zinc-500">
          <span>Frontline Roofing</span>
          <span className="h-1.5 w-1.5 bg-gold" aria-hidden />
          <span className="text-zinc-700">{section}</span>
        </nav>
        <h1 className="mt-1.5 font-display text-[30px] leading-tight text-navy">{title}</h1>
      </div>
      {right}
    </div>
  );
}
