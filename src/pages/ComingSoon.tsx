import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { Construction } from 'lucide-react';
import { NAV } from '../nav';
import { PageHeader } from '../components/layout/PageHeader';

export function ComingSoon() {
  const { pathname } = useLocation();
  const [params] = useSearchParams();
  const item = NAV.find((n) => n.path === pathname);
  const context = [...params.entries()].filter(([k]) => k !== 'from');

  return (
    <div className="mx-auto max-w-[1440px]">
      <PageHeader section={item?.label ?? 'Not found'} title={item?.label ?? 'Not found'} />
      <div className="mt-5 border-t-[3px] border-gold bg-white px-6 py-14 text-center">
        <Construction className="mx-auto h-6 w-6 text-zinc-500" aria-hidden />
        <p className="mt-2 font-display text-lg text-navy">Coming in next step</p>
        {item && (
          <p className="mt-1 text-xs text-zinc-500">
            Data will come from <code className="rounded bg-zinc-100 px-1 py-px">src/data/{item.services[0]}.ts</code>
          </p>
        )}
        {context.length > 0 && (
          <div className="mx-auto mt-4 max-w-md bg-zinc-100/70 px-3 py-2 text-left text-xs text-zinc-600">
            <p className="font-medium text-zinc-700">Deep-link context received{params.get('from') ? ` from ${params.get('from')}` : ''}:</p>
            <ul className="mt-1 space-y-0.5">
              {context.map(([k, v]) => <li key={k}><span className="text-zinc-500">{k}</span> = <code>{v}</code></li>)}
            </ul>
          </div>
        )}
        <Link to="/" className="mt-5 inline-flex h-8 items-center bg-navy px-3 font-display text-[11px] uppercase tracking-[0.1em] text-white hover:bg-navy-panel">← Back to Dashboard</Link>
      </div>
    </div>
  );
}
