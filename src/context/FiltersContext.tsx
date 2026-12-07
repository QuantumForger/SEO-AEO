import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { PRIORITY_TAGS, presetRange, type DateRange, type GlobalFilters, type PriorityTag } from '../data';

const STORAGE_KEY = 'frontline-seo:filters:v1';

const defaults = (): GlobalFilters => ({ pageId: 'all', dateRange: presetRange('28d'), tags: [...PRIORITY_TAGS] });

function load(): GlobalFilters {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaults();
    const f = JSON.parse(raw) as GlobalFilters;
    // presets are relative: re-anchor to today on load
    if (f.dateRange.preset !== 'custom') f.dateRange = presetRange(f.dateRange.preset);
    return f;
  } catch {
    return defaults();
  }
}

interface Ctx {
  filters: GlobalFilters;
  setPageId: (id: string) => void;
  setDateRange: (r: DateRange) => void;
  toggleTag: (t: PriorityTag) => void;
  reset: () => void;
  isDefault: boolean;
}
const FiltersContext = createContext<Ctx | null>(null);

export function FiltersProvider({ children }: { children: ReactNode }) {
  const [filters, setFilters] = useState<GlobalFilters>(load);
  useEffect(() => localStorage.setItem(STORAGE_KEY, JSON.stringify(filters)), [filters]);

  const setPageId = useCallback((pageId: string) => setFilters((f) => ({ ...f, pageId })), []);
  const setDateRange = useCallback((dateRange: DateRange) => setFilters((f) => ({ ...f, dateRange })), []);
  const toggleTag = useCallback(
    (t: PriorityTag) =>
      setFilters((f) => ({
        ...f,
        tags: f.tags.includes(t) ? f.tags.filter((x) => x !== t) : PRIORITY_TAGS.filter((x) => x === t || f.tags.includes(x)),
      })),
    [],
  );
  const reset = useCallback(() => setFilters(defaults()), []);
  const isDefault = JSON.stringify(filters) === JSON.stringify(defaults());

  const value = useMemo(() => ({ filters, setPageId, setDateRange, toggleTag, reset, isDefault }), [filters, setPageId, setDateRange, toggleTag, reset, isDefault]);
  return <FiltersContext.Provider value={value}>{children}</FiltersContext.Provider>;
}

export function useFilters(): Ctx {
  const c = useContext(FiltersContext);
  if (!c) throw new Error('useFilters must be used inside FiltersProvider');
  return c;
}
