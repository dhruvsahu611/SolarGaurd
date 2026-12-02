import { useEffect, useMemo, useState } from 'react';
import { FiBarChart2, FiTrendingDown } from 'react-icons/fi';
import { analyticsService } from '../../services/analyticsService';
import { DATA_LABELS, SOLAR_DEFAULTS } from '../../utils/constants';
import { formatNumber, formatPercent } from '../../utils/formatters';

function buildLocalWarrantyCurve(plant, years = 10) {
  const year1 = Number(plant?.year1WarrantyPct) || SOLAR_DEFAULTS.YEAR_1_WARRANTY_PCT;
  const annualDeg =
    Number(plant?.annualDegradationPct) || SOLAR_DEFAULTS.ANNUAL_DEGRADATION_PCT;

  return Array.from({ length: years }, (_, idx) => {
    const year = idx + 1;
    const guaranteedOutputPct = Number(
      Math.max(0, year1 - (year - 1) * annualDeg).toFixed(2)
    );
    return {
      year,
      guaranteedOutputPct,
      simulated: year > 1,
    };
  });
}

export default function WarrantyAndTrendCard({ plant, logs = [] }) {
  const [apiCurve, setApiCurve] = useState([]);

  useEffect(() => {
    let active = true;
    async function loadWarranty() {
      if (!plant?._id) {
        setApiCurve([]);
        return;
      }
      try {
        const res = await analyticsService.getWarranty(plant._id);
        const list = Array.isArray(res?.data?.curve)
          ? res.data.curve
          : Array.isArray(res?.curve)
          ? res.curve
          : [];
        if (active) setApiCurve(list);
      } catch {
        if (active) setApiCurve([]);
      }
    }
    loadWarranty();
    return () => {
      active = false;
    };
  }, [plant?._id, plant?.year1WarrantyPct, plant?.annualDegradationPct]);

  const warrantyCurve = useMemo(() => {
    if (apiCurve.length > 0) return apiCurve;
    return buildLocalWarrantyCurve(plant, 10);
  }, [apiCurve, plant]);

  const recentLogs = useMemo(() => {
    return [...logs].slice(0, 7).reverse();
  }, [logs]);

  const maxDailyKwh = useMemo(() => {
    const vals = recentLogs.flatMap((l) => [
      Number(l.actualKwh) || 0,
      Number(l.expectedKwh) || 0,
    ]);
    return Math.max(10, ...vals);
  }, [recentLogs]);

  return (
    <div className="rounded-2xl border border-stone-200/90 bg-white p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <FiBarChart2 className="h-4 w-4 text-amber-700" />
          <h2 className="text-base font-semibold text-slate-900">
            Generation Trend & Warranty Curve
          </h2>
        </div>
        <span className="rounded-full border border-stone-200 bg-stone-50 px-2.5 py-0.5 text-[11px] font-medium text-slate-600">
          {DATA_LABELS.SIMULATED_DATA} on future years
        </span>
      </div>

      {/* Actual vs Expected Recent Logs */}
      <div className="mt-4">
        <p className="text-xs font-medium text-slate-700">
          Recent Daily Output: Actual vs. Expected (kWh)
        </p>

        {recentLogs.length === 0 ? (
          <p className="mt-2 rounded-xl border border-stone-100 bg-stone-50/70 p-3 text-xs text-slate-500">
            Add daily generation logs to see actual vs. expected bars here.
          </p>
        ) : (
          <div className="mt-3 space-y-2.5">
            {recentLogs.map((log, idx) => {
              const actual = Number(log.actualKwh) || 0;
              const expected = Number(log.expectedKwh) || 0;
              const actualWidth = Math.min(100, Math.round((actual / maxDailyKwh) * 100));
              const expectedWidth = Math.min(
                100,
                Math.round((expected / maxDailyKwh) * 100)
              );
              const isLow = expected > 0 && actual / expected < 0.75;

              return (
                <div
                  key={log._id || `${log.date}-${idx}`}
                  className="rounded-xl border border-stone-100 bg-stone-50/60 p-2.5"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-800">{log.date}</span>
                    <span
                      className={`font-medium ${
                        isLow ? 'text-rose-700' : 'text-emerald-700'
                      }`}
                    >
                      {formatNumber(actual, 1)} / {formatNumber(expected, 1)} kWh
                    </span>
                  </div>

                  <div className="mt-2 space-y-1">
                    <div className="h-2 w-full overflow-hidden rounded-full bg-stone-200/80">
                      <div
                        style={{ width: `${actualWidth}%` }}
                        className={`h-full rounded-full ${
                          isLow ? 'bg-rose-500' : 'bg-amber-500'
                        }`}
                      />
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-stone-200/50">
                      <div
                        style={{ width: `${expectedWidth}%` }}
                        className="h-full rounded-full bg-slate-400"
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 10-Year Warranty Degradation Curve */}
      <div className="mt-6 border-t border-stone-100 pt-4">
        <div className="flex items-center justify-between">
          <p className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700">
            <FiTrendingDown className="h-3.5 w-3.5 text-amber-700" />
            10-Year Guaranteed Output Curve
          </p>
          <span className="text-[11px] text-slate-500">Year 1 to Year 10</span>
        </div>

        <div className="mt-3 grid grid-cols-5 gap-2 sm:grid-cols-10">
          {warrantyCurve.map((pt) => {
            const pct = Number(pt.guaranteedOutputPct) || 0;
            const barHeight = Math.max(15, Math.min(100, Math.round(pct)));
            return (
              <div
                key={pt.year}
                title={`Year ${pt.year}: ${pct}% (${pt.simulated ? 'Projected' : 'Year-1 Baseline'})`}
                className="flex flex-col items-center rounded-lg border border-stone-100 bg-stone-50/70 p-1.5"
              >
                <div className="flex h-16 w-full items-end justify-center">
                  <div
                    style={{ height: `${barHeight}%` }}
                    className={`w-3 rounded-t ${
                      pt.year === 1 ? 'bg-emerald-600' : 'bg-amber-500/85'
                    }`}
                  />
                </div>
                <span className="mt-1 text-[10px] font-semibold text-slate-700">
                  Y{pt.year}
                </span>
                <span className="text-[10px] text-slate-500">
                  {formatPercent(pct, 1)}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}