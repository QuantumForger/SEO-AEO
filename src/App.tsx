import { Route, Routes } from 'react-router-dom';
import { FiltersProvider } from './context/FiltersContext';
import { AppLayout } from './components/layout/AppLayout';
import { Dashboard } from './pages/Dashboard';
import { ComingSoon } from './pages/ComingSoon';
import { KeywordResearch } from './pages/KeywordResearch';
import { NAV } from './nav';

export default function App() {
  return (
    <FiltersProvider>
      <Routes>
        <Route element={<AppLayout />}>
          <Route index element={<Dashboard />} />
          <Route path="/keywords" element={<KeywordResearch />} />
          {NAV.filter((n) => n.path !== '/' && n.path !== '/keywords').map((n) => (
            <Route key={n.path} path={n.path} element={<ComingSoon />} />
          ))}
          <Route path="*" element={<ComingSoon />} />
        </Route>
      </Routes>
    </FiltersProvider>
  );
}
