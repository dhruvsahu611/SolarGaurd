import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useAuth } from './AuthContext';
import { plantService } from '../services/plantService';

const PlantContext = createContext(null);
const ACTIVE_PLANT_KEY = 'solarguard_active_plant_id';

export function PlantProvider({ children }) {
  const { isAuthenticated, loading: authLoading } = useAuth();

  const [plants, setPlants] = useState([]);
  const [activePlantId, setActivePlantId] = useState(
    () => localStorage.getItem(ACTIVE_PLANT_KEY) || ''
  );
  const [loadingPlants, setLoadingPlants] = useState(false);

  const fetchPlants = useCallback(async () => {
    if (!isAuthenticated) {
      setPlants([]);
      setActivePlantId('');
      return [];
    }

    setLoadingPlants(true);
    try {
      const res = await plantService.getAll();
      const list = Array.isArray(res?.data) ? res.data : Array.isArray(res) ? res : [];
      setPlants(list);

      const savedId = localStorage.getItem(ACTIVE_PLANT_KEY) || '';
      const matched = list.find((p) => String(p._id) === String(savedId));
      const nextId = matched ? matched._id : list[0]?._id || '';

      setActivePlantId(nextId);
      if (nextId) {
        localStorage.setItem(ACTIVE_PLANT_KEY, nextId);
      } else {
        localStorage.removeItem(ACTIVE_PLANT_KEY);
      }

      return list;
    } catch {
      return [];
    } finally {
      setLoadingPlants(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    if (!authLoading) {
      fetchPlants();
    }
  }, [authLoading, fetchPlants]);

  const selectPlant = useCallback((plantId) => {
    const idStr = plantId ? String(plantId) : '';
    setActivePlantId(idStr);
    if (idStr) {
      localStorage.setItem(ACTIVE_PLANT_KEY, idStr);
    } else {
      localStorage.removeItem(ACTIVE_PLANT_KEY);
    }
  }, []);

  const setPlantsList = useCallback((nextList) => {
    const arr = Array.isArray(nextList) ? nextList : [];
    setPlants(arr);
  }, []);

  const createPlant = useCallback(
    async (payload) => {
      try {
        const res = await plantService.create(payload);
        const created = res?.data || res;
        if (created?._id) {
          setPlants((prev) => [...prev, created]);
          selectPlant(created._id);
          return created;
        }
      } catch {
        // Fallback when backend is offline
      }

      const fallbackPlant = {
        ...payload,
        _id: payload._id || `plant-${Date.now()}`,
      };
      setPlants((prev) => [...prev, fallbackPlant]);
      selectPlant(fallbackPlant._id);
      return fallbackPlant;
    },
    [selectPlant]
  );

  const activePlant = useMemo(
    () => plants.find((p) => String(p._id) === String(activePlantId)) || null,
    [plants, activePlantId]
  );

  return (
    <PlantContext.Provider
      value={{
        plants,
        activePlant,
        activePlantId,
        loadingPlants,
        selectPlant,
        setPlantsList,
        createPlant,
        refreshPlants: fetchPlants,
      }}
    >
      {children}
    </PlantContext.Provider>
  );
}

export function usePlant() {
  const ctx = useContext(PlantContext);
  if (!ctx) {
    throw new Error('usePlant must be used inside PlantProvider');
  }
  return ctx;
}