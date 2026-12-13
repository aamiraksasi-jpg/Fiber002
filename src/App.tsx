import { useState } from 'react';
import type { FaultStatus } from './lib/types';
import { DataProvider } from './context/DataContext';
import { BottomNav, type PageId } from './components/BottomNav';
import { DashboardPage } from './pages/DashboardPage';
import { FaultsPage } from './pages/FaultsPage';
import { AreasPage } from './pages/AreasPage';
import { SearchPage } from './pages/SearchPage';
import { StatsPage } from './pages/StatsPage';
import { BackupPage } from './pages/BackupPage';

function AppContent() {
  const [page, setPage] = useState<PageId>('dashboard');
  const [faultsFilter, setFaultsFilter] = useState<FaultStatus | 'all' | 'open'>('all');
  const [targetAreaId, setTargetAreaId] = useState<string | null>(null);
  const [targetPboId, setTargetPboId] = useState<string | null>(null);

  const navigate = (p: PageId, status: FaultStatus | 'all' | 'open' = 'all') => {
    setTargetAreaId(null);
    setTargetPboId(null);
    setPage(p);
    if (p === 'faults') setFaultsFilter(status);
    window.scrollTo({ top: 0 });
  };

  const openAreaFromSearch = (areaId: string) => {
    setTargetAreaId(areaId);
    setTargetPboId(null);
    setPage('areas');
    window.scrollTo({ top: 0 });
  };

  const openPboFromSearch = (pboId: string) => {
    setTargetAreaId(null);
    setTargetPboId(pboId);
    setPage('areas');
    window.scrollTo({ top: 0 });
  };

  return (
    <div className="min-h-screen bg-navy-900">
      <div className="max-w-md mx-auto px-4 pt-6 pb-28">
        {page === 'dashboard' && <DashboardPage onNavigate={navigate} />}
        {page === 'faults' && <FaultsPage initialStatus={faultsFilter} />}
        {page === 'areas' && <AreasPage initialAreaId={targetAreaId} initialPboId={targetPboId} />}
        {page === 'search' && <SearchPage onOpenArea={openAreaFromSearch} onOpenPbo={openPboFromSearch} />}
        {page === 'stats' && <StatsPage />}
        {page === 'backup' && <BackupPage />}
      </div>
      <BottomNav active={page} onChange={navigate} />
    </div>
  );
}

export default function App() {
  return (
    <DataProvider>
      <AppContent />
    </DataProvider>
  );
}
