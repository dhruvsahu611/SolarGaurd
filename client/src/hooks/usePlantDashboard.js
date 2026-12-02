import { useCallback, useEffect, useState } from 'react';
import { usePlant } from '../context/PlantContext';
import { plantService } from '../services/plantService';
import { logService } from '../services/logService';
import { billService } from '../services/billService';
import { analyticsService } from '../services/analyticsService';

export function usePlantDashboard() {
  const { activePlantId, setPlantsList } = usePlant();

  const [logs, setLogs] = useState([]);
  const [bills, setBills] = useState([]);
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const loadPlants = useCallback(async () => {
    try {
      const res = await plantService.getAll();
      const list = Array.isArray(res?.data) ? res.data : Array.isArray(res) ? res : [];
      setPlantsList(list);
      return list;
    } catch (err) {
      setPlantsList([]);
      return [];
    }
  }, [setPlantsList]);

  const loadPlantDetails = useCallback(async (plantId) => {
    if (!plantId) {
      setLogs([]);
      setBills([]);
      setOverview(null);
      return;
    }

    setLoading(true);
    setError('');

    try {
      const [logsRes, billsRes, overviewRes] = await Promise.allSettled([
        logService.getByPlant(plantId),
        billService.getByPlant(plantId),
        analyticsService.getOverview(plantId),
      ]);

      if (logsRes.status === 'fulfilled') {
        const val = logsRes.value?.data ?? logsRes.value ?? [];
        setLogs(Array.isArray(val) ? val : []);
      }

      if (billsRes.status === 'fulfilled') {
        const val = billsRes.value?.data ?? billsRes.value ?? [];
        setBills(Array.isArray(val) ? val : []);
      }

      if (overviewRes.status === 'fulfilled') {
        setOverview(overviewRes.value?.data ?? overviewRes.value ?? null);
      }
    } catch (err) {
      setError(err?.message || 'Failed to load plant workspace data.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPlants();
  }, [loadPlants]);

  useEffect(() => {
    loadPlantDetails(activePlantId);
  }, [activePlantId, loadPlantDetails]);

  const refreshAll = useCallback(async () => {
    await loadPlants();
    if (activePlantId) {
      await loadPlantDetails(activePlantId);
    }
  }, [activePlantId, loadPlants, loadPlantDetails]);

  return {
    logs,
    bills,
    overview,
    loading,
    error,
    loadPlants,
    refreshAll,
  };
}