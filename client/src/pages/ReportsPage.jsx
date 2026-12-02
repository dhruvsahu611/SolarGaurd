import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { FiArrowLeft, FiDownload, FiFileText, FiPrinter } from 'react-icons/fi';
import { usePlant } from '../context/PlantContext';
import { logService } from '../services/logService';
import { billService } from '../services/billService';
import { analyticsService } from '../services/analyticsService';
import { formatNumber, formatPercent, formatRupees } from '../utils/formatters';

function escapeCsvValue(val) {
  const str = String(val ?? '');
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replaceAll('"', '""')}"`;
  }
  return str;
}

function downloadCsvFile(filename, headers, rows) {
  const lines = [
    headers.map(escapeCsvValue).join(','),
    ...rows.map((row) => row.map(escapeCsvValue).join(',')),
  ];
  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export default function ReportsPage() {
  const { activePlant, activePlantId, plants, selectPlant } = usePlant();

  const [logs, setLogs] = useState([]);
  const [bills, setBills] = useState([]);
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(false);

  const loadReportData = useCallback(async (plantId) => {
    if (!plantId) {
      setLogs([]);
      setBills([]);
      setOverview(null);
      return;
    }

    setLoading(true);
    try {
      const [logsRes, billsRes, ovRes] = await Promise.allSettled([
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
        setLogs(list);
      }

      if (billsRes.status === 'fulfilled') {
        const list = Array.isArray(billsRes.value?.data)
          ? billsRes.value.data
          : Array.isArray(billsRes.value)
          ? billsRes.value
          : [];
        setBills(list);
      }

      if (ovRes.status === 'fulfilled') {
        setOverview(ovRes.value?.data || ovRes.value || null);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadReportData(activePlantId);
  }, [activePlantId, loadReportData]);

  const summary = useMemo(() => {
    const tariff = Number(activePlant?.tariffRatePerUnit) || 6.5;
    const totalActual =
      overview?.totalActualKwh ??
      logs.reduce((sum, item) => sum + (Number(item.actualKwh) || 0), 0);
    const totalExpected =
      overview?.totalExpectedKwh ??
      logs.reduce((sum, item) => sum + (Number(item.expectedKwh) || 0), 0);
    const estimatedSavings =
      overview?.estimatedSavingsRs ?? Number((totalActual * tariff).toFixed(2));
    const mismatchCount = bills.filter((b) => Boolean(b.isMismatch)).length;

    return {
      totalActual,
      totalExpected,
      estimatedSavings,
      mismatchCount,
    };
  }, [activePlant, logs, bills, overview]);

  const handleDownloadLogsCsv = () => {
    if (!activePlant || logs.length === 0) {
      toast.error('No generation logs available to export.');
      return;
    }

    const safeName = activePlant.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    downloadCsvFile(
      `${safeName}-daily-logs.csv`,
      ['Date', 'Actual (kWh)', 'Expected (kWh)', 'Irradiance', 'Status'],
      logs.map((l) => {
        const exp = Number(l.expectedKwh) || 0;
        const act = Number(l.actualKwh) || 0;
        const status = exp > 0 && act / exp < 0.75 ? 'Below 75%' : 'Normal';
        return [l.date, act, exp, l.irradiance ?? '', status];
      })
    );
    toast.success('Daily logs CSV downloaded');
  };

  const handleDownloadBillsCsv = () => {
    if (!activePlant || bills.length === 0) {
      toast.error('No DISCOM bills available to export.');
      return;
    }

    const safeName = activePlant.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    downloadCsvFile(
      `${safeName}-discom-bills.csv`,
      [
        'Billing Month',
        'Bill Credited Export (kWh)',
        'Estimated Export (kWh)',
        'Mismatch (%)',
        'Bill Credit (Rs)',
        'Audit Status',
      ],
      bills.map((b) => [
        b.monthLabel,
        b.billExportUnits,
        b.estimatedExportUnits,
        b.mismatchPct ?? '',
        b.billCreditAmount ?? 0,
        b.isMismatch ? 'Mismatch (>5%)' : 'Within 5%',
      ])
    );
    toast.success('DISCOM bills CSV downloaded');
  };

  const handlePrintReport = () => {
    window.print();
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-stone-200/90 bg-white p-5 sm:p-6">
        <div>
          <Link
            to="/dashboard"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900"
          >
            <FiArrowLeft className="h-3.5 w-3.5" />
            Back to Dashboard
          </Link>
          <h1 className="mt-2 flex items-center gap-2 text-2xl font-semibold tracking-tight text-slate-900">
            <FiFileText className="h-5 w-5 text-amber-700" />
            Audit & Performance Report
          </h1>
          <p className="mt-1 text-xs text-slate-600 sm:text-sm">
            {activePlant
              ? `${activePlant.name} (${activePlant.systemSizeKw} kW) · Tariff ₹${activePlant.tariffRatePerUnit}/unit`
              : 'Select or add a plant on the dashboard to view and export reports.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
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

          <button
            type="button"
            onClick={handleDownloadLogsCsv}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-stone-50"
          >
            <FiDownload className="h-3.5 w-3.5" />
            Logs CSV
          </button>

          <button
            type="button"
            onClick={handleDownloadBillsCsv}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-stone-50"
          >
            <FiDownload className="h-3.5 w-3.5" />
            Bills CSV
          </button>

          <button
            type="button"
            onClick={handlePrintReport}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-amber-400/80 bg-amber-100/85 px-3.5 py-2 text-xs font-semibold text-amber-950 hover:bg-amber-200/75"
          >
            <FiPrinter className="h-3.5 w-3.5" />
            Print / PDF
          </button>
        </div>
      </div>

      {/* Summary Row */}
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-stone-200/90 bg-white p-4">
          <p className="text-xs font-medium text-slate-500">Total Actual Output</p>
          <p className="mt-1.5 text-xl font-semibold text-slate-900">
            {formatNumber(summary.totalActual, 1)} kWh
          </p>
          <p className="mt-1 text-xs text-slate-600">
            Expected: {formatNumber(summary.totalExpected, 1)} kWh
          </p>
        </div>

        <div className="rounded-xl border border-stone-200/90 bg-white p-4">
          <p className="text-xs font-medium text-slate-500">Estimated Savings</p>
          <p className="mt-1.5 text-xl font-semibold text-slate-900">
            {formatRupees(summary.estimatedSavings)}
          </p>
          <p className="mt-1 text-xs text-slate-600">{logs.length} log entries</p>
        </div>

        <div className="rounded-xl border border-stone-200/90 bg-white p-4">
          <p className="text-xs font-medium text-slate-500">DISCOM Bills Audited</p>
          <p className="mt-1.5 text-xl font-semibold text-slate-900">{bills.length}</p>
          <p className="mt-1 text-xs text-slate-600">5% mismatch tolerance rule</p>
        </div>

        <div className="rounded-xl border border-stone-200/90 bg-white p-4">
          <p className="text-xs font-medium text-slate-500">Export Mismatches</p>
          <p className="mt-1.5 text-xl font-semibold text-slate-900">
            {summary.mismatchCount}
          </p>
          <p className="mt-1 text-xs text-slate-600">Bills exceeding ±5% threshold</p>
        </div>
      </div>

      {loading ? (
        <div className="mt-6 rounded-2xl border border-stone-200 bg-white p-6 text-xs text-slate-600">
          Loading plant report records...
        </div>
      ) : (
        <div className="mt-6 space-y-6">
          {/* Generation Logs Table */}
          <div className="rounded-2xl border border-stone-200/90 bg-white p-5 sm:p-6">
            <h2 className="text-base font-semibold text-slate-900">
              Daily Generation Log Report
            </h2>
            {logs.length === 0 ? (
              <p className="mt-3 text-xs text-slate-500">No generation logs recorded yet.</p>
            ) : (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-stone-200 text-slate-500">
                      <th className="py-2 pr-4 font-semibold">Date</th>
                      <th className="py-2 px-4 font-semibold">Actual (kWh)</th>
                      <th className="py-2 px-4 font-semibold">Expected (kWh)</th>
                      <th className="py-2 px-4 font-semibold">Irradiance</th>
                      <th className="py-2 pl-4 font-semibold">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100 text-slate-800">
                    {logs.map((l, idx) => {
                      const exp = Number(l.expectedKwh) || 0;
                      const act = Number(l.actualKwh) || 0;
                      const isLow = exp > 0 && act / exp < 0.75;
                      return (
                        <tr key={l._id || `${l.date}-${idx}`}>
                          <td className="py-2.5 pr-4 font-medium">{l.date}</td>
                          <td className="py-2.5 px-4">{formatNumber(act, 1)}</td>
                          <td className="py-2.5 px-4">{formatNumber(exp, 1)}</td>
                          <td className="py-2.5 px-4">
                            {l.irradiance !== undefined ? formatNumber(l.irradiance, 1) : '—'}
                          </td>
                          <td className="py-2.5 pl-4">
                            <span
                              className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-medium ${
                                isLow
                                  ? 'bg-rose-50 text-rose-700'
                                  : 'bg-emerald-50 text-emerald-700'
                              }`}
                            >
                              {isLow ? 'Below 75%' : 'Normal'}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* DISCOM Bills Table */}
          <div className="rounded-2xl border border-stone-200/90 bg-white p-5 sm:p-6">
            <h2 className="text-base font-semibold text-slate-900">
              DISCOM Bill & Export Audit Report
            </h2>
            {bills.length === 0 ? (
              <p className="mt-3 text-xs text-slate-500">No DISCOM bills audited yet.</p>
            ) : (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-stone-200 text-slate-500">
                      <th className="py-2 pr-4 font-semibold">Month</th>
                      <th className="py-2 px-4 font-semibold">Billed Export</th>
                      <th className="py-2 px-4 font-semibold">Estimated Export</th>
                      <th className="py-2 px-4 font-semibold">Variance</th>
                      <th className="py-2 px-4 font-semibold">Credit</th>
                      <th className="py-2 pl-4 font-semibold">Audit Result</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100 text-slate-800">
                    {bills.map((b, idx) => (
                      <tr key={b._id || `${b.monthLabel}-${idx}`}>
                        <td className="py-2.5 pr-4 font-medium">{b.monthLabel}</td>
                        <td className="py-2.5 px-4">
                          {formatNumber(b.billExportUnits, 1)} kWh
                        </td>
                        <td className="py-2.5 px-4">
                          {formatNumber(b.estimatedExportUnits, 1)} kWh
                        </td>
                        <td className="py-2.5 px-4">
                          {b.mismatchPct !== undefined
                            ? formatPercent(Math.abs(b.mismatchPct), 1)
                            : '—'}
                        </td>
                        <td className="py-2.5 px-4">
                          {formatRupees(b.billCreditAmount || 0)}
                        </td>
                        <td className="py-2.5 pl-4">
                          <span
                            className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-medium ${
                              b.isMismatch
                                ? 'bg-amber-50 text-amber-800'
                                : 'bg-emerald-50 text-emerald-700'
                            }`}
                          >
                            {b.isMismatch ? 'Mismatch (>5%)' : 'Within 5%'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}