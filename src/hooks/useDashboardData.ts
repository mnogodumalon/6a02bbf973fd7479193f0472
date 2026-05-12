import { useState, useEffect, useMemo, useCallback } from 'react';
import type { MeldungEinreichen } from '@/types/app';
import { LivingAppsService } from '@/services/livingAppsService';

export function useDashboardData() {
  const [meldungEinreichen, setMeldungEinreichen] = useState<MeldungEinreichen[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const fetchAll = useCallback(async () => {
    setError(null);
    try {
      const [meldungEinreichenData] = await Promise.all([
        LivingAppsService.getMeldungEinreichen(),
      ]);
      setMeldungEinreichen(meldungEinreichenData);
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Fehler beim Laden der Daten'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  // Silent background refresh (no loading state change → no flicker)
  useEffect(() => {
    async function silentRefresh() {
      try {
        const [meldungEinreichenData] = await Promise.all([
          LivingAppsService.getMeldungEinreichen(),
        ]);
        setMeldungEinreichen(meldungEinreichenData);
      } catch {
        // silently ignore — stale data is better than no data
      }
    }
    function handleRefresh() { void silentRefresh(); }
    window.addEventListener('dashboard-refresh', handleRefresh);
    return () => window.removeEventListener('dashboard-refresh', handleRefresh);
  }, []);

  return { meldungEinreichen, setMeldungEinreichen, loading, error, fetchAll };
}