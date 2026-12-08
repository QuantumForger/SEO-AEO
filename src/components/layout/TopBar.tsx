import { Globe, Menu, RotateCcw } from 'lucide-react';
import { useFilters } from '../../context/FiltersContext';
import { MoneyPageFilter } from '../filters/MoneyPageFilter';
import { DateRangePicker } from '../filters/DateRangePicker';
import { PriorityTagFilter } from '../filters/PriorityTagFilter';

export function TopBar({ onMenu }: { onMenu: () => void }) {
  const { reset, isDefault } = useFilters();
  return (
    <div className="sticky top-0 z-20 bg-navy shadow-[0_1px_0_#253340]">
      <div className="flex min-h-16 flex-wrap items-center gap-2 px-4 py-2.5 lg:px-7">
        <button className="-ml-1 p-1.5 text-zinc-300 hover:text-white lg:hidden" onClick={onMenu} aria-label="Open menu">
          <Menu className="h-5 w-5" />
        </button>
        <MoneyPageFilter />
        <DateRangePicker />
        <PriorityTagFilter />
        {!isDefault && (
          <button onClick={reset} className="inline-flex items-center gap-1 px-2 py-1.5 text-xs text-zinc-300 hover:text-white">
            <RotateCcw className="h-3.5 w-3.5" /> Reset
          </button>
        )}
        <div className="ml-auto flex items-center gap-3">
          <span className="hidden items-center gap-1.5 text-sm text-zinc-300 md:inline-flex">
            <Globe className="h-4 w-4 text-zinc-400" aria-hidden /> gcfroofs.com
          </span>
        </div>
      </div>
    </div>
  );
}
