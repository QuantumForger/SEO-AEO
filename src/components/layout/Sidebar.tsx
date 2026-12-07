import { NavLink } from 'react-router-dom';
import { Phone, X } from 'lucide-react';
import { NAV } from '../../nav';

export function Sidebar({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <>
      {open && <div className="fixed inset-0 z-30 bg-navy/40 lg:hidden" onClick={onClose} aria-hidden />}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col bg-navy text-zinc-300 transition-transform lg:static lg:translate-x-0 ${open ? 'translate-x-0' : '-translate-x-full'}`}
        aria-label="Sections"
      >
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-navy-panel px-4">
          <img src="/brand/frontline-logo-reversed.png" alt="Frontline Roofing logo" className="mr-3 h-10 w-auto shrink-0" />
          <div className="min-w-0 flex-1">
            <p className="truncate font-display text-[14px] font-bold uppercase tracking-[0.16em] text-gold">Frontline Roofing</p>
            <p className="truncate font-display text-[10px] uppercase tracking-[0.22em] text-white">SEO & AI Visibility</p>
          </div>
          <button className="p-1 text-zinc-300 hover:text-white lg:hidden" onClick={onClose} aria-label="Close menu">
            <X className="h-4 w-4" />
          </button>
        </div>
        <nav className="flex-1 overflow-y-auto py-3">
          {NAV.map(({ path, label, icon: Icon }) => (
            <NavLink
              key={path}
              to={path}
              end={path === '/'}
              onClick={onClose}
              className={({ isActive }) =>
                `group flex items-center gap-3 border-l-[3px] py-2.5 pl-[17px] pr-4 text-[14px] transition-colors ${
                  isActive ? 'border-gold bg-navy-panel font-medium text-white' : 'border-transparent hover:bg-navy-panel/60 hover:text-white'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <Icon className={`h-[18px] w-[18px] shrink-0 ${isActive ? 'text-gold' : 'text-zinc-400 group-hover:text-zinc-300'}`} aria-hidden />
                  {label}
                </>
              )}
            </NavLink>
          ))}
        </nav>
        <div className="space-y-2 border-t border-navy-panel px-5 py-4 text-[11px] leading-snug text-zinc-400">
          <p className="flex items-center gap-2 font-display uppercase tracking-[0.12em] text-gold">
            <Phone className="h-3.5 w-3.5" aria-hidden /> 601-436-6970
          </p>
          <p>South Mississippi · Pearl River, Stone, Forrest, Hancock, Harrison & Lamar counties</p>
        </div>
      </aside>
    </>
  );
}
