import { useState } from 'react';
import toast from 'react-hot-toast';
import { FiCpu, FiFileText, FiMessageSquare, FiSend } from 'react-icons/fi';
import { aiService } from '../../services/aiService';

const QUICK_PROMPTS = [
  'Kal ka weather aur solar output kaisa rahega?',
  'Do my panels need cleaning or service?',
  'Is there any DISCOM bill export mismatch?',
];

export default function SolarAssistantCard({ plant, logs = [], bills = [] }) {
  const [activeTab, setActiveTab] = useState('qa');
  const [question, setQuestion] = useState('');
  const [rawText, setRawText] = useState('');
  const [loading, setLoading] = useState(false);
  const [resultText, setResultText] = useState('');
  const [mlMeta, setMlMeta] = useState(null);

  const buildLocalFallbackAnswer = (q) => {
    if (!plant) {
      return 'Please select or add a solar plant first to run diagnostics.';
    }
    const qLower = q.toLowerCase();
    const totalActual = logs.reduce((s, l) => s + (Number(l.actualKwh) || 0), 0);
    const totalExpected = logs.reduce((s, l) => s + (Number(l.expectedKwh) || 0), 0);
    const lowDays = logs.filter(
      (l) => l.expectedKwh > 0 && l.actualKwh / l.expectedKwh < 0.75
    ).length;
    const mismatchCount = bills.filter((b) => b.isMismatch).length;

    if (qLower.includes('bill') || qLower.includes('discom') || qLower.includes('export')) {
      return `Audited ${bills.length} bill(s) for ${plant.name}. ${mismatchCount} bill(s) exceed the 5% DISCOM export tolerance.`;
    }
    if (qLower.includes('clean') || qLower.includes('dust')) {
      return `Based on ${logs.length} logged day(s) (${totalActual.toFixed(1)} / ${totalExpected.toFixed(1)} kWh), check panel surface if gradual 14-day drop exceeds 8%.`;
    }
    return `${plant.name} (${plant.systemSizeKw} kW): ${totalActual.toFixed(1)} kWh actual vs ${totalExpected.toFixed(1)} kWh expected across ${logs.length} log(s). ${lowDays} day(s) fell below 75% threshold.`;
  };

  const handleAsk = async (promptOverride) => {
    const query = (promptOverride ?? question).trim();
    if (!query) {
      toast.error('Please enter a diagnostic question.');
      return;
    }
    if (!plant?._id) {
      toast.error('Add or select a plant first.');
      return;
    }

    setLoading(true);
    setMlMeta(null);
    try {
      const res = await aiService.askAssistant(plant._id, query);
      setResultText(res?.answer || buildLocalFallbackAnswer(query));
      if (res?.mlAdvice?.prediction || res?.mlAdvice?.weather) {
        setMlMeta({
          city: res.mlAdvice.city,
          predictedTomorrowKwh: res.mlAdvice.prediction?.predictedTomorrowKwh,
          tomorrowIrradianceKwhM2: res.mlAdvice.weather?.tomorrowIrradianceKwhM2,
          avgCloudCoverPct: res.mlAdvice.weather?.avgCloudCoverPct,
          maxRainProbPct: res.mlAdvice.weather?.maxRainProbPct,
        });
      }
      if (promptOverride) setQuestion(promptOverride);
    } catch {
      setResultText(buildLocalFallbackAnswer(query));
    } finally {
      setLoading(false);
    }
  };

  const handleExtract = async (e) => {
    e.preventDefault();
    if (!rawText.trim()) {
      toast.error('Paste bill or panel spec text first.');
      return;
    }

    setLoading(true);
    setMlMeta(null);
    try {
      const res = await aiService.extractDocument(rawText.trim());
      const nums = Array.isArray(res?.extractedNumbers) ? res.extractedNumbers : [];
      setResultText(
        res?.summary ||
          (nums.length > 0
            ? `Extracted numeric values: ${nums.join(', ')}. Review before saving to Bill Audit.`
            : 'No numeric values detected in pasted text.')
      );
    } catch {
      const fallbackNums = rawText.match(/\d+(?:\.\d+)?/g) || [];
      setResultText(
        fallbackNums.length > 0
          ? `Detected values: ${fallbackNums.join(', ')}. Verify units before entering in Bill Audit.`
          : 'No numeric values detected in pasted text.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="rounded-2xl border border-stone-200/90 bg-white p-5 sm:p-6">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <FiCpu className="h-4 w-4 text-amber-700" />
          <h2 className="text-base font-semibold text-slate-900">
            AI Diagnostic & Bill Helper
          </h2>
        </div>
        <span className="rounded-full border border-stone-200 bg-stone-50 px-2.5 py-0.5 text-[11px] font-medium text-slate-600">
          ML + Weather Ready
        </span>
      </div>

      <div className="mt-3 flex gap-2 border-b border-stone-100 pb-3">
        <button
          type="button"
          onClick={() => {
            setActiveTab('qa');
            setResultText('');
            setMlMeta(null);
          }}
          className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
            activeTab === 'qa'
              ? 'border border-amber-300 bg-amber-50 text-amber-950'
              : 'text-slate-600 hover:bg-stone-100'
          }`}
        >
          <FiMessageSquare className="h-3.5 w-3.5" />
          Plant Q&A
        </button>

        <button
          type="button"
          onClick={() => {
            setActiveTab('extract');
            setResultText('');
            setMlMeta(null);
          }}
          className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
            activeTab === 'extract'
              ? 'border border-amber-300 bg-amber-50 text-amber-950'
              : 'text-slate-600 hover:bg-stone-100'
          }`}
        >
          <FiFileText className="h-3.5 w-3.5" />
          Bill / Spec Text
        </button>
      </div>

      {activeTab === 'qa' ? (
        <div className="mt-3 space-y-3">
          <p className="text-xs text-slate-500">
            Ask about tomorrow&apos;s weather forecast, expected kWh, cleaning/service, or DISCOM bill audits.
          </p>

          <div className="flex flex-wrap gap-1.5">
            {QUICK_PROMPTS.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => handleAsk(item)}
                className="cursor-pointer rounded-full border border-stone-200 bg-stone-50 px-2.5 py-1 text-[11px] text-slate-700 transition-colors hover:border-amber-300 hover:bg-amber-50/70"
              >
                {item}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleAsk();
            }}
            className="flex gap-2"
          >
            <input
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="e.g. Kal weather kaisa rahega aur kya karna chahiye?"
              className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs text-slate-900 outline-none focus:border-amber-600"
            />
            <button
              type="submit"
              disabled={loading}
              className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-amber-400/80 bg-amber-100/85 px-3.5 py-2 text-xs font-semibold text-amber-950 hover:bg-amber-200/75 disabled:opacity-60"
            >
              <FiSend className="h-3.5 w-3.5" />
              {loading ? '...' : 'Ask'}
            </button>
          </form>
        </div>
      ) : (
        <form onSubmit={handleExtract} className="mt-3 space-y-3">
          <p className="text-xs text-slate-500">
            Paste DISCOM bill lines or panel datasheet text to extract numeric values for review.
          </p>
          <textarea
            rows={3}
            value={rawText}
            onChange={(e) => setRawText(e.target.value)}
            placeholder="e.g. Export units credited: 190 kWh, Tariff Rs 6.50/unit, Year 1 warranty 97%"
            className="w-full rounded-lg border border-stone-300 bg-white p-2.5 text-xs text-slate-900 outline-none focus:border-amber-600"
          />
          <button
            type="submit"
            disabled={loading}
            className="w-full cursor-pointer rounded-lg border border-amber-400/80 bg-amber-100/85 px-4 py-2 text-xs font-semibold text-amber-950 hover:bg-amber-200/75 disabled:opacity-60"
          >
            {loading ? 'Extracting...' : 'Extract Values'}
          </button>
        </form>
      )}

      {mlMeta && (
        <div className="mt-3 flex flex-wrap gap-2 text-[11px]">
          {mlMeta.city && (
            <span className="rounded-md border border-amber-200 bg-amber-50/80 px-2 py-0.5 font-medium text-amber-950">
              Location: {mlMeta.city}
            </span>
          )}
          {typeof mlMeta.predictedTomorrowKwh === 'number' && (
            <span className="rounded-md border border-emerald-200 bg-emerald-50/80 px-2 py-0.5 font-medium text-emerald-900">
              Tomorrow Est.: {mlMeta.predictedTomorrowKwh} kWh
            </span>
          )}
          {typeof mlMeta.maxRainProbPct === 'number' && (
            <span className="rounded-md border border-stone-200 bg-stone-50 px-2 py-0.5 text-slate-700">
              Rain Chance: {mlMeta.maxRainProbPct}% · Cloud: {mlMeta.avgCloudCoverPct}%
            </span>
          )}
        </div>
      )}

      {resultText && (
        <div className="mt-3 rounded-xl border border-stone-200 bg-stone-50/80 p-3.5 text-xs leading-relaxed text-slate-800">
          {resultText}
        </div>
      )}
    </div>
  );
}