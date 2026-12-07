import { FileText } from 'lucide-react';
import { pagesService, type PageOption } from '../../data';
import { useFilters } from '../../context/FiltersContext';
import { useServiceData } from '../../hooks/useServiceData';

const GROUPS: PageOption['group'][] = ['Service pages', 'Location pages', 'Supporting pages'];

export function MoneyPageFilter() {
  const { filters, setPageId } = useFilters();
  const options = useServiceData(() => pagesService.getPageOptions(), 'pageOptions');
  const disabled = options.status !== 'success';

  return (
    <label className="relative inline-flex items-center">
      <span className="sr-only">Money page</span>
      <FileText className="pointer-events-none absolute left-2 h-3.5 w-3.5 text-zinc-400" aria-hidden />
      <select
        value={filters.pageId}
        onChange={(e) => setPageId(e.target.value)}
        disabled={disabled}
        className="h-9 max-w-[16rem] truncate border border-navy-muted bg-navy-panel pl-7 pr-7 text-[13px] text-white hover:border-zinc-400 focus:border-gold focus:outline-none disabled:text-zinc-400 [&_optgroup]:bg-white [&_optgroup]:text-zinc-500 [&_option]:bg-white [&_option]:text-zinc-900"
      >
        {options.status === 'loading' && <option value={filters.pageId}>Loading pages…</option>}
        {options.status === 'error' && <option value={filters.pageId}>Pages unavailable</option>}
        {options.status === 'success' && (
          <>
            <option value="all">All pages</option>
            {GROUPS.map((g) => (
              <optgroup key={g} label={g}>
                {options.data.filter((o) => o.group === g).map((o) => (
                  <option key={o.id} value={o.id}>{o.label} — {o.path}</option>
                ))}
              </optgroup>
            ))}
          </>
        )}
      </select>
    </label>
  );
}
