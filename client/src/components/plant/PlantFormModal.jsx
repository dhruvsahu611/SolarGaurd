import { useState } from 'react';
import { FiX, FiSun } from 'react-icons/fi';
import { SOLAR_DEFAULTS } from '../../utils/constants';
import { validatePlantForm } from '../../utils/validators';

const INITIAL_FORM = {
  name: '',
  systemSizeKw: '',
  pincode: '',
  lat: '',
  lon: '',
  performanceRatio: SOLAR_DEFAULTS.PERFORMANCE_RATIO,
  tariffRatePerUnit: '6.5',
  year1WarrantyPct: SOLAR_DEFAULTS.YEAR_1_WARRANTY_PCT,
  annualDegradationPct: SOLAR_DEFAULTS.ANNUAL_DEGRADATION_PCT,
};

export default function PlantFormModal({ isOpen, onClose, onCreatePlant }) {
  const [form, setForm] = useState(INITIAL_FORM);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: '' }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validationErrors = validatePlantForm(form);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setSubmitting(true);
    try {
      await onCreatePlant({
        _id: `plant-${Date.now()}`,
        name: form.name.trim(),
        systemSizeKw: Number(form.systemSizeKw),
        pincode: form.pincode.trim(),
        lat: form.lat !== '' ? Number(form.lat) : null,
        lon: form.lon !== '' ? Number(form.lon) : null,
        performanceRatio: Number(form.performanceRatio) || SOLAR_DEFAULTS.PERFORMANCE_RATIO,
        tariffRatePerUnit: Number(form.tariffRatePerUnit),
        year1WarrantyPct: Number(form.year1WarrantyPct) || SOLAR_DEFAULTS.YEAR_1_WARRANTY_PCT,
        annualDegradationPct:
          Number(form.annualDegradationPct) || SOLAR_DEFAULTS.ANNUAL_DEGRADATION_PCT,
      });
      setForm(INITIAL_FORM);
      setErrors({});
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/35 p-4 backdrop-blur-2xs">
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-stone-200 bg-white p-6 shadow-lg">
        <div className="flex items-center justify-between border-b border-stone-100 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-amber-200 bg-amber-50 text-amber-900">
              <FiSun className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-slate-900">Add Solar Plant</h2>
              <p className="text-xs text-slate-500">
                Configure capacity, location, tariff, and warranty baseline
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-stone-100 hover:text-slate-800"
          >
            <FiX className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700">
              Plant / Rooftop Label *
            </label>
            <input
              type="text"
              value={form.name}
              onChange={(e) => handleChange('name', e.target.value)}
              placeholder="e.g. Home Rooftop Main"
              className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm text-slate-900 outline-none focus:border-amber-600"
            />
            {errors.name && <p className="mt-1 text-xs text-red-600">{errors.name}</p>}
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700">
                System Size (kW) *
              </label>
              <input
                type="number"
                step="0.1"
                value={form.systemSizeKw}
                onChange={(e) => handleChange('systemSizeKw', e.target.value)}
                placeholder="e.g. 5.0"
                className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm text-slate-900 outline-none focus:border-amber-600"
              />
              {errors.systemSizeKw && (
                <p className="mt-1 text-xs text-red-600">{errors.systemSizeKw}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">
                Tariff Rate (₹ / unit) *
              </label>
              <input
                type="number"
                step="0.1"
                value={form.tariffRatePerUnit}
                onChange={(e) => handleChange('tariffRatePerUnit', e.target.value)}
                className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm text-slate-900 outline-none focus:border-amber-600"
              />
              {errors.tariffRatePerUnit && (
                <p className="mt-1 text-xs text-red-600">{errors.tariffRatePerUnit}</p>
              )}
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-medium text-slate-700">
                Pincode (6-digit)
              </label>
              <input
                type="text"
                maxLength={6}
                value={form.pincode}
                onChange={(e) => handleChange('pincode', e.target.value)}
                placeholder="462001"
                className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm text-slate-900 outline-none focus:border-amber-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">
                Latitude (Optional)
              </label>
              <input
                type="number"
                step="any"
                value={form.lat}
                onChange={(e) => handleChange('lat', e.target.value)}
                placeholder="23.2599"
                className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm text-slate-900 outline-none focus:border-amber-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">
                Longitude (Optional)
              </label>
              <input
                type="number"
                step="any"
                value={form.lon}
                onChange={(e) => handleChange('lon', e.target.value)}
                placeholder="77.4126"
                className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm text-slate-900 outline-none focus:border-amber-600"
              />
            </div>
          </div>
          {(errors.pincode || errors.lat || errors.lon) && (
            <p className="text-xs text-red-600">
              {errors.pincode || errors.lat || errors.lon}
            </p>
          )}

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-medium text-slate-700">
                Performance Ratio
              </label>
              <input
                type="number"
                step="0.01"
                value={form.performanceRatio}
                onChange={(e) => handleChange('performanceRatio', e.target.value)}
                className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm text-slate-900 outline-none focus:border-amber-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">
                Year-1 Warranty (%)
              </label>
              <input
                type="number"
                step="0.5"
                value={form.year1WarrantyPct}
                onChange={(e) => handleChange('year1WarrantyPct', e.target.value)}
                className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm text-slate-900 outline-none focus:border-amber-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">
                Annual Deg. (%/yr)
              </label>
              <input
                type="number"
                step="0.1"
                value={form.annualDegradationPct}
                onChange={(e) => handleChange('annualDegradationPct', e.target.value)}
                className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm text-slate-900 outline-none focus:border-amber-600"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2.5 border-t border-stone-100 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="cursor-pointer rounded-lg border border-stone-300 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-stone-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="cursor-pointer rounded-lg border border-amber-400/80 bg-amber-100/85 px-4 py-2 text-xs font-semibold text-amber-950 transition-colors hover:bg-amber-200/75 disabled:opacity-60"
            >
              {submitting ? 'Saving...' : 'Save Solar Plant'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}