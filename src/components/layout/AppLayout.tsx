import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { TopBar } from './TopBar';

export function AppLayout() {
  const [open, setOpen] = useState(false);
  return (
    <div className="flex h-full">
      <Sidebar open={open} onClose={() => setOpen(false)} />
      <div className="flex min-w-0 flex-1 flex-col overflow-y-auto">
        <TopBar onMenu={() => setOpen(true)} />
        <main className="flex-1 px-4 py-6 lg:px-7">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
