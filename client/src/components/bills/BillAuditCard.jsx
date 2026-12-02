import { useState } from 'react';
import { FiFileText, FiAlertCircle, FiCheckCircle } from 'react-icons/fi';
import { formatNumber, formatPercent, formatRupees } from '../../utils/formatters';
import { SOLAR_DEFAULTS } from '../../utils/constants';

export default function BillAuditCard({ plant, bills = [], onAddBill }) {
  const [monthLabel, setMonthLabel] = useState('Nov 2026');
  const [billExportUnits, setBillExportUnits] = useState('');
  const [estimatedExportUnits, setEstimatedExportUnits] = useState('');
  const [billCreditAmount, setBillCreditAmount] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const tariff = Number(plant?.tariffRatePerUnit) || 6.5;
  const billedNum = Number(billExportUnits);
  const autoCreditPlaceholder =
    !Number.isNaN(billedNum) && billedNum > 0
      ? `Est. ₹${Math.round(billedNum * tariff)} @ ₹${tariff}/u`
      : `Rate ₹${tariff}/u`;

  const handleSubmit = async (e) => {
    e.preventDefault();
    const cleanMonth = monthLabel.trim();
    const billed = Number(billExportUnits);
    const estimated = Number(estimatedExportUnits);
    const creditVal = billCreditAmount === '' ? 0 : Number(billCreditAmount);

    if (
      !cleanMonth ||
      Number.isNaN(billed) ||
      billed < 0 ||
      Number.isNaN(estimated) ||
      estimated <= 0
    ) {
      setError('Enter valid month, non-negative billed export units, and positive estimated export units.');
      return;
    }

    if (Number.isNaN(creditVal) || creditVal < 0) {
      setError('Bill credit amount cannot be negative.');
      return;
    }

    setError('');
    setSubmitting(true);
    try {
      const mismatchPct = ((estimated - billed) / estimated) * 100;
      const isMismatch =
        Math.abs(mismatchPct) > SOLAR_DEFAULTS.DISCOM_MISMATCH_TOLERANCE_PCT;

      await onAddBill({
        _id: `bill-${Date.now()}`,
        monthLabel: cleanMonth,
        billExportUnits: billed,
        estimatedExportUnits: estimated,
        billCreditAmount: creditVal,
        mismatchPct,
        isMismatch,
      });

      setBillExportUnits('');
      setEstimatedExportUnits('');
      setBillCreditAmount('');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="rounded-2xl border border-stone-200/90 bg-white p-5 sm:p-6">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold text-slate-900">DISCOM Bill & Export Audit</h2>
          <p className="text-xs text-slate-500">
            Compare bill export units against estimated export ({SOLAR_DEFAULTS.DISCOM_MISMATCH_TOLERANCE_PCT}% tolerance)
          </p>
        </div>
        <FiFileText className="h-4 w-4 text-amber-800" />
      </div>

      <form onSubmit={handleSubmit} className="mt-4 grid gap-3 sm:grid-cols-2">
        <div>
          <label className="block text-xs font-medium text-slate-700">Billing Month</label>
          <input
            type="text"
            value={monthLabel}
            onChange={(e) => setMonthLabel(e.target.value)}
            placeholder="e.g. Nov 2026"
            className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-xs text-slate-900 outline-none focus:border-amber-600"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700">
            Bill Credited Export (kWh)
          </label>
          <input
            type="number"
            min="0"
            step="0.1"
            value={billExportUnits}
            onChange={(e) => setBillExportUnits(e.target.value)}
            placeholder="e.g. 210"
            className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-xs text-slate-900 outline-none focus:border-amber-600"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700">
            Estimated Export (kWh)
          </label>
          <input
            type="number"
            min="0.1"
            step="0.1"
            value={estimatedExportUnits}
            onChange={(e) => setEstimatedExportUnits(e.target.value)}
            placeholder="e.g. 240"
            className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-xs text-slate-900 outline-none focus:border-amber-600"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700">
            Bill Credit Value (₹ Optional)
          </label>
          <input
            type="number"
            min="0"
            step="1"
            value={billCreditAmount}
            onChange={(e) => setBillCreditAmount(e.target.value)}
            placeholder={autoCreditPlaceholder}
            className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-xs text-slate-900 outline-none focus:border-amber-600"
          />
        </div>

        <div className="sm:col-span-2">
          <button
            type="submit"
            disabled={!plant || submitting}
            className="w-full cursor-pointer rounded-lg border border-amber-400/80 bg-amber-100/85 px-4 py-2 text-xs font-semibold text-amber-950 transition-colors hover:bg-amber-200/75 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {submitting ? 'Auditing...' : 'Run Export Credit Check'}
          </button>
        </div>
      </form>

      {error && <p className="mt-2 text-xs text-red-600">{error}</p>}

      <div className="mt-5 space-y-2.5">
        {bills.length === 0 ? (
          <p className="text-xs text-slate-500">No monthly bills audited yet.</p>
        ) : (
          bills.map((b) => (
            <div
              key={b._id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-stone-200/80 bg-[#faf8f4] px-3.5 py-2.5 text-xs"
            >
              <div>
                <p className="font-semibold text-slate-900">{b.monthLabel}</p>
                <p className="text-slate-600">
                  Billed: {formatNumber(b.billExportUnits, 1)} kWh vs Est:{' '}
                  {formatNumber(b.estimatedExportUnits, 1)} kWh
                  {b.billCreditAmount > 0 ? ` · Credit: ${formatRupees(b.billCreditAmount)}` : ''}
                </p>
              </div>

              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium ${
                  b.isMismatch
                    ? 'bg-amber-100 text-amber-950'
                    : 'bg-emerald-50 text-emerald-800'
                }`}
              >
                {b.isMismatch ? (
                  <>
                    <FiAlertCircle className="h-3.5 w-3.5" />
                    Mismatch ({formatPercent(Math.abs(b.mismatchPct), 1)})
                  </>
                ) : (
                  <>
                    <FiCheckCircle className="h-3.5 w-3.5" />
                    Within {SOLAR_DEFAULTS.DISCOM_MISMATCH_TOLERANCE_PCT}%
                  </>
                )}
              </span>
            </div>
          ))
        )}
      </div>
    </div>
  );
}