import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { FiFileText, FiPlus, FiSun } from 'react-icons/fi';
import { useAuth } from '../context/AuthContext';
import { usePlant } from '../context/PlantContext';
import { logService } from '../services/logService';
import { billService } from '../services/billService';
import { analyticsService } from '../services/analyticsService';
import { DATA_LABELS, SOLAR_DEFAULTS } from '../utils/constants';
import { formatNumber, formatPercent, formatRupees } from '../utils/formatters';
import PlantFormModal from '../components/plant/PlantFormModal';
import DailyLogCard from '../components/logs/DailyLogCard';
import BillAuditCard from '../components/bills/BillAuditCard';
import SolarAssistantCard from '../components/ai/SolarAssistantCard';
import WarrantyAndTrendCard from '../components/analytics/WarrantyAndTrendCard';

export default function DashboardPage() {
  const { user } = useAuth();
  const { plants, activePlant, activePlantId, selectPlant, createPlant } = usePlant();

  const [isPlantModalOpen, setIsPlantModalOpen] = useState(false);
  const [logsByPlant, setLogsByPlant] = useState({});
  const [billsByPlant, setBillsByPlant] = useState({});
  const [overviewByPlant, setOverviewByPlant] = useState({});

  const currentLogs = useMemo(
    () => (activePlantId ? logsByPlant[activePlantId] || [] : []),
    [logsByPlant, activePlantId]
  );

  const currentBills = useMemo(
    () => (activePlantId ? billsByPlant[activePlantId] || [] : []),
    [billsByPlant, activePlantId]
  );

  const currentOverview = useMemo(
    () => (activePlantId ? overviewByPlant[activePlantId] || null : null),
    [overviewByPlant, activePlantId]
  );

  const syncPlantWorkspace = useCallback(async (plantId) => {
    if (!plantId) return;

    const [logsRes, billsRes, overviewRes] = await Promise.allSettled([
      logService.getByPlant(plantId),
      billService.getByPlant(plantId),
      analyticsService.getOverview(plantId),
    ]);

    if (logsRes.status === 'fulfilled') {
      const list = Array.isArray(logsRes.value?.data)
        ? logsRes.value.data
        : Array.isArray(logsRes.value)
        ? logsRes.value
        : [];
      setLogsByPlant((prev) => ({ ...prev, [plantId]: list }));
    }

    if (billsRes.status === 'fulfilled') {
      const list = Array.isArray(billsRes.value?.data)
        ? billsRes.value.data
        : Array.isArray(billsRes.value)
        ? billsRes.value
        : [];
      setBillsByPlant((prev) => ({ ...prev, [plantId]: list }));
    }

    if (overviewRes.status === 'fulfilled') {
      const ov = overviewRes.value?.data || overviewRes.value || null;
      if (ov) {
        setOverviewByPlant((prev) => ({ ...prev, [plantId]: ov }));
      }
    }
  }, []);

  useEffect(() => {
    if (activePlantId) {
      syncPlantWorkspace(activePlantId);
    }
  }, [activePlantId, syncPlantWorkspace]);

  const handleCreatePlant = async (newPlantPayload) => {
    const created = await createPlant(newPlantPayload);
    toast.success(`Added plant "${created.name}"`);
  };

  const handleAddLog = async (newLogPayload) => {
    if (!activePlantId) return;

    try {
      const res = await logService.create(activePlantId, newLogPayload);
      const savedLog = res?.data || res || newLogPayload;
      setLogsByPlant((prev) => ({
        ...prev,
        [activePlantId]: [savedLog, ...(prev[activePlantId] || [])],
      }));
      const ovRes = await analyticsService.getOverview(activePlantId).catch(() => null);
      if (ovRes?.data) {
        setOverviewByPlant((prev) => ({ ...prev, [activePlantId]: ovRes.data }));
      }
    } catch {
      setLogsByPlant((prev) => ({
        ...prev,
        [activePlantId]: [newLogPayload, ...(prev[activePlantId] || [])],
      }));
    }

    toast.success('Daily generation log added');
  };

  const handleDeleteLog = async (logId) => {
    if (!activePlantId) return;

    try {
      await logService.remove(activePlantId, logId);
    } catch {
      // Fallback to local removal when offline
    }

    setLogsByPlant((prev) => ({
      ...prev,
      [activePlantId]: (prev[activePlantId] || []).filter((item) => item._id !== logId),
    }));

    const ovRes = await analyticsService.getOverview(activePlantId).catch(() => null);
    if (ovRes?.data) {
      setOverviewByPlant((prev) => ({ ...prev, [activePlantId]: ovRes.data }));
    }

    toast.success('Log removed');
  };

  const handleAddBill = async (newBillPayload) => {
    if (!activePlantId) return;

    try {
      const res = await billService.create(activePlantId, newBillPayload);
      const savedBill = res?.data || res || newBillPayload;
      setBillsByPlant((prev) => ({
        ...prev,
        [activePlantId]: [savedBill, ...(prev[activePlantId] || [])],
      }));
      const ovRes = await analyticsService.getOverview(activePlantId).catch(() => null);
      if (ovRes?.data) {
        setOverviewByPlant((prev) => ({ ...prev, [activePlantId]: ovRes.data }));
      }
    } catch {
      setBillsByPlant((prev) => ({
        ...prev,
        [activePlantId]: [newBillPayload, ...(prev[activePlantId] || [])],
      }));
    }

    toast.success('Bill audit recorded');
  };

  const metrics = useMemo(() => {
    if (currentOverview) {
      return {
        totalActual: Number(currentOverview.totalActualKwh) || 0,
        totalExpected: Number(currentOverview.totalExpectedKwh) || 0,
        faultTriggered: Boolean(currentOverview.faultAlert?.triggered),
        lowStreakDays: Number(currentOverview.faultAlert?.lowDaysCount) || 0,
        soilingDropPct: Number(currentOverview.cleaningAlert?.dropPct) || 0,
        cleaningTriggered: Boolean(currentOverview.cleaningAlert?.triggered),
        estimatedSavings: Number(currentOverview.estimatedSavingsRs) || 0,
        year1Warranty:
          Number(activePlant?.year1WarrantyPct) || SOLAR_DEFAULTS.YEAR_1_WARRANTY_PCT,
      };
    }

    const totalActual = currentLogs.reduce((sum, l) => sum + (Number(l.actualKwh) || 0), 0);
    const totalExpected = currentLogs.reduce((sum, l) => sum + (Number(l.expectedKwh) || 0), 0);

    const lowStreakDays = currentLogs.filter(
      (l) =>
        l.expectedKwh > 0 &&
        l.actualKwh / l.expectedKwh < SOLAR_DEFAULTS.SUDDEN_DROP_THRESHOLD_RATIO
    ).length;

    const faultTriggered = lowStreakDays >= SOLAR_DEFAULTS.SUDDEN_DROP_MIN_DAYS;

    const recentSlice = currentLogs.slice(0, SOLAR_DEFAULTS.SOILING_WINDOW_DAYS);
    let soilingDropPct = 0;
    if (recentSlice.length >= 2) {
      const first = Number(recentSlice[recentSlice.length - 1].actualKwh) || 0;
      const last = Number(recentSlice[0].actualKwh) || 0;
      if (first > 0) {
        soilingDropPct = Number((((first - last) / first) * 100).toFixed(1));
      }
    }

    const tariff = Number(activePlant?.tariffRatePerUnit) || 6.5;
    const estimatedSavings = totalActual * tariff;
    const year1Warranty =
      Number(activePlant?.year1WarrantyPct) || SOLAR_DEFAULTS.YEAR_1_WARRANTY_PCT;

    return {
      totalActual,
      totalExpected,
      faultTriggered,
      lowStreakDays,
      soilingDropPct,
      cleaningTriggered:
        soilingDropPct >= SOLAR_DEFAULTS.SOILING_DECLINE_THRESHOLD * 100,
      estimatedSavings,
      year1Warranty,
    };
  }, [activePlant, currentLogs, currentOverview]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <section className="rounded-2xl border border-stone-200/90 bg-white p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-0.5 text-xs font-medium text-emerald-800">
              <FiSun className="h-3.5 w-3.5" />
              {user?.name || 'User'} Workspace
            </span>
            <h1 className="mt-2 text-2xl font-semibold tracking-tight text-slate-900">
              {activePlant ? activePlant.name : 'Solar Dashboard'}
            </h1>
            <p className="mt-1 text-xs text-slate-600 sm:text-sm">
              {activePlant
                ? `${activePlant.systemSizeKw} kW · PR ${activePlant.performanceRatio} · Tariff ₹${activePlant.tariffRatePerUnit}/unit`
                : 'Add your first solar system to log daily generation, run DISCOM export audits, and check savings.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {plants.length > 0 && (
              <select
                value={activePlantId}
                onChange={(e) => selectPlant(e.target.value)}
                className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs font-medium text-slate-800 outline-none focus:border-amber-600"
              >
                {plants.map((p) => (
                  <option key={p._id} value={p._id}>
                    {p.name} ({p.systemSizeKw} kW)
                  </option>
                ))}
              </select>
            )}

            <Link
              to="/reports"
              className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 transition-colors hover:bg-stone-50"
            >
              <FiFileText className="h-3.5 w-3.5 text-amber-700" />
              <span>Reports & Export</span>
            </Link>

            <button
              type="button"
              onClick={() => setIsPlantModalOpen(true)}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-amber-400/80 bg-amber-100/85 px-4 py-2 text-xs font-semibold text-amber-950 transition-colors hover:bg-amber-200/75"
            >
              <FiPlus className="h-4 w-4" />
              <span>Add Plant</span>
            </button>
          </div>
        </div>
      </section>

      <section className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-stone-200/90 bg-white p-4">
          <p className="text-xs font-medium text-slate-500">Actual vs. Expected</p>
          <p className="mt-1.5 text-xl font-semibold text-slate-900">
            {formatNumber(metrics.totalActual, 1)} / {formatNumber(metrics.totalExpected, 1)} kWh
          </p>
          <p className="mt-1 text-xs text-slate-600">
            {metrics.faultTriggered
              ? `Fault alert: ${metrics.lowStreakDays} days <75%`
              : 'No multi-day fault triggered'}
          </p>
        </div>

        <div className="rounded-xl border border-stone-200/90 bg-white p-4">
          <p className="text-xs font-medium text-slate-500">
            Soiling Trend ({SOLAR_DEFAULTS.SOILING_WINDOW_DAYS}d)
          </p>
          <p className="mt-1.5 text-xl font-semibold text-slate-900">
            {metrics.soilingDropPct > 0
              ? `-${formatPercent(metrics.soilingDropPct, 1)}`
              : '0.0%'}
          </p>
          <p className="mt-1 text-xs text-slate-600">
            {metrics.cleaningTriggered
              ? 'Cleaning check recommended'
              : 'Gradual dust decline within normal range'}
          </p>
        </div>

        <div className="rounded-xl border border-stone-200/90 bg-white p-4">
          <p className="text-xs font-medium text-slate-500">Estimated Savings</p>
          <p className="mt-1.5 text-xl font-semibold text-slate-900">
            {formatRupees(metrics.estimatedSavings)}
          </p>
          <p className="mt-1 text-xs text-slate-600">
            Based on {formatNumber(metrics.totalActual, 1)} kWh logged
          </p>
        </div>

        <div className="rounded-xl border border-stone-200/90 bg-white p-4">
          <p className="text-xs font-medium text-slate-500">Year-1 Warranty Baseline</p>
          <p className="mt-1.5 text-xl font-semibold text-slate-900">
            {formatPercent(metrics.year1Warranty, 1)}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {DATA_LABELS.SIMULATED_DATA} applies beyond logged years
          </p>
        </div>
      </section>

      <section className="mt-6 grid gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          <DailyLogCard
            plant={activePlant}
            logs={currentLogs}
            onAddLog={handleAddLog}
            onDeleteLog={handleDeleteLog}
          />
          <BillAuditCard
            plant={activePlant}
            bills={currentBills}
            onAddBill={handleAddBill}
          />
        </div>

        <div className="space-y-6 lg:col-span-5">
          <div className="rounded-2xl border border-stone-200/90 bg-white p-5 sm:p-6">
            <h2 className="text-base font-semibold text-slate-900">Best Appliance Window</h2>
            <p className="mt-1 text-xs text-slate-500">
              Peak solar hours for heavy household loads (washing machine, pump, EV/water heating)
            </p>
            <div className="mt-4 rounded-xl border border-amber-200/80 bg-amber-50/60 p-4">
              <p className="text-sm font-semibold text-amber-950">
                11:30 AM – 2:30 PM (Peak Daylight)
              </p>
              <p className="mt-1 text-xs text-slate-600">
                Connect hourly irradiance forecast in backend/ML service for day-specific slot scoring.
              </p>
            </div>
          </div>

          <SolarAssistantCard
            plant={activePlant}
            logs={currentLogs}
            bills={currentBills}
          />

          <WarrantyAndTrendCard
            plant={activePlant}
            logs={currentLogs}
          />
        </div>
      </section>

      <PlantFormModal
        isOpen={isPlantModalOpen}
        onClose={() => setIsPlantModalOpen(false)}
        onCreatePlant={handleCreatePlant}
      />
    </div>
  );
}