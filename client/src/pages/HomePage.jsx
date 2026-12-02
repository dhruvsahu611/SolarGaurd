import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  FiActivity,
  FiArrowRight,
  FiBarChart2,
  FiCheckCircle,
  FiCpu,
  FiFileText,
  FiShield,
  FiSun,
  FiZap,
} from 'react-icons/fi';
import { useAuth } from '../context/AuthContext';
import { SOLAR_DEFAULTS } from '../utils/constants';
import { formatNumber, formatPercent, formatRupees } from '../utils/formatters';

function SolarHeroClipart() {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-amber-200/80 bg-gradient-to-br from-amber-50 via-[#fffdf7] to-emerald-50/60 p-5 shadow-2xs">
      <svg
        viewBox="0 0 420 230"
        className="h-48 w-full sm:h-52"
        role="img"
        aria-label="Rooftop solar panels, sun rays, and net meter export illustration"
      >
        {/* Warm sky glow & sun */}
        <circle cx="345" cy="54" r="38" fill="#fef08a" opacity="0.65" />
        <circle cx="345" cy="54" r="22" fill="#f59e0b" />
        <g stroke="#f59e0b" strokeWidth="2.5" strokeLinecap="round" opacity="0.85">
          <line x1="345" y1="16" x2="345" y2="24" />
          <line x1="345" y1="84" x2="345" y2="92" />
          <line x1="307" y1="54" x2="315" y2="54" />
          <line x1="375" y1="54" x2="383" y2="54" />
          <line x1="318" y1="27" x2="324" y2="33" />
          <line x1="366" y1="75" x2="372" y2="81" />
        </g>

        {/* Sun rays toward rooftop */}
        <g stroke="#eab308" strokeWidth="1.5" strokeDasharray="4 4" opacity="0.7">
          <line x1="322" y1="72" x2="175" y2="122" />
          <line x1="334" y1="84" x2="220" y2="132" />
        </g>

        {/* House / Rooftop silhouette */}
        <polygon points="55,130 165,86 275,130" fill="#1e293b" />
        <rect x="78" y="130" width="174" height="68" rx="6" fill="#ffffff" stroke="#cbd5e1" strokeWidth="2" />

        {/* Solar Panel Array on Roof */}
        <polygon points="96,118 165,91 225,115 156,142" fill="#0f766e" stroke="#115e59" strokeWidth="2" />
        <line x1="120" y1="109" x2="180" y2="133" stroke="#99f6e4" strokeWidth="1.2" opacity="0.7" />
        <line x1="143" y1="100" x2="203" y2="124" stroke="#99f6e4" strokeWidth="1.2" opacity="0.7" />
        <line x1="128" y1="105" x2="150" y2="139" stroke="#99f6e4" strokeWidth="1.2" opacity="0.7" />
        <line x1="154" y1="95" x2="176" y2="129" stroke="#99f6e4" strokeWidth="1.2" opacity="0.7" />

        {/* House windows & door */}
        <rect x="98" y="148" width="32" height="28" rx="4" fill="#fef3c7" stroke="#d97706" strokeWidth="1.5" />
        <rect x="145" y="152" width="28" height="46" rx="3" fill="#e2e8f0" />
        <rect x="192" y="148" width="36" height="28" rx="4" fill="#ecfdf5" stroke="#059669" strokeWidth="1.5" />

        {/* Net meter & export line */}
        <rect x="296" y="142" width="84" height="54" rx="8" fill="#ffffff" stroke="#f59e0b" strokeWidth="2" />
        <text x="338" y="162" textAnchor="middle" fontSize="10" fontWeight="700" fill="#0f172a">
          NET METER
        </text>
        <text x="338" y="177" textAnchor="middle" fontSize="9.5" fontWeight="600" fill="#059669">
          Export Audit ±5%
        </text>
        <text x="338" y="190" textAnchor="middle" fontSize="8.5" fill="#64748b">
          DISCOM Ready
        </text>

        <path d="M252 168 H296" stroke="#d97706" strokeWidth="2.5" />
        <polygon points="292,163 300,168 292,173" fill="#d97706" />

        {/* Ground line */}
        <line x1="24" y1="198" x2="396" y2="198" stroke="#94a3b8" strokeWidth="2" />
      </svg>

      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-amber-200/70 pt-3 text-xs">
        <span className="font-semibold text-slate-800">
          Physics Baseline + DISCOM Audit + AI Helper
        </span>
        <span className="rounded-full bg-emerald-100/80 px-2.5 py-0.5 font-medium text-emerald-900">
          Zero-Cost Stack
        </span>
      </div>
    </div>
  );
}

const WORKFLOW_TABS = [
  {
    id: 'generation',
    label: 'Generation & Faults',
    badge: 'Deterministic kW × Irradiance × PR',
    title: 'Spot Low-Output Days & Dust Drops Early',
    description:
      'Compare daily inverter generation against expected output. If output drops below 75% on multiple days or 14-day trend dips noticeably, SolarGuard AI highlights potential fault or cleaning needs.',
    bullets: [
      'Instant expected daily kWh calculation from plant capacity and PR',
      'Clear status badges for normal vs. underperforming days',
      '10-year warranty degradation curve with transparent projection labels',
    ],
  },
  {
    id: 'discom',
    label: 'DISCOM Bill Audit',
    badge: '5% Export Credit Tolerance',
    title: 'Verify Exported Solar Units on Your Monthly Bill',
    description:
      'Enter billed export units, estimated export units, and credit value to check whether your monthly DISCOM bill aligns within the 5% tolerance band.',
    bullets: [
      'Highlights export mismatches exceeding ±5% tolerance',
      'Tracks tariff rate and estimated rupee savings per plant',
      'Keeps monthly audit history persistent across reloads',
    ],
  },
  {
    id: 'reports',
    label: 'AI Helper & Reports',
    badge: 'CSV & Print / PDF Export',
    title: 'Ask Plant Questions & Download Clean Reports',
    description:
      'Use rule-grounded Q&A on your plant records, extract numbers from pasted bill/spec text, and export clean CSV or print-ready audit reports from /reports.',
    bullets: [
      'Grounded answers referencing actual logs and audited bills',
      'One-click CSV download for daily logs and DISCOM bills',
      'Print / Save as PDF summary view for records or reviews',
    ],
  },
];

export default function HomePage() {
  const { isAuthenticated } = useAuth();

  // Interactive simulator state
  const [systemKw, setSystemKw] = useState(5);
  const [irradiance, setIrradiance] = useState(5.2);
  const [tariff, setTariff] = useState(6.5);
  const [billedExport, setBilledExport] = useState(190);
  const [estimatedExport, setEstimatedExport] = useState(240);
  const [activeTabId, setActiveTabId] = useState('generation');

  const simMetrics = useMemo(() => {
    const pr = SOLAR_DEFAULTS.PERFORMANCE_RATIO;
    const dailyExpected = Number((systemKw * irradiance * pr).toFixed(2));
    const monthlyExpected = Number((dailyExpected * 30).toFixed(1));
    const monthlySavings = Number((monthlyExpected * tariff).toFixed(0));

    const estNum = Number(estimatedExport) || 0;
    const billNum = Number(billedExport) || 0;
    const variancePct =
      estNum > 0 ? Number((Math.abs((estNum - billNum) / estNum) * 100).toFixed(1)) : 0;
    const isMismatch = variancePct > SOLAR_DEFAULTS.DISCOM_MISMATCH_TOLERANCE_PCT;

    return {
      dailyExpected,
      monthlyExpected,
      monthlySavings,
      variancePct,
      isMismatch,
    };
  }, [systemKw, irradiance, tariff, billedExport, estimatedExport]);

  const currentTab =
    WORKFLOW_TABS.find((tab) => tab.id === activeTabId) || WORKFLOW_TABS[0];

  return (
    <div
      className="min-h-screen"
      style={{
        backgroundImage:
          'radial-gradient(circle at 12% 8%, rgba(251, 191, 36, 0.14), transparent 36%), radial-gradient(circle at 88% 18%, rgba(16, 185, 129, 0.11), transparent 34%)',
      }}
    >
      {/* SECTION 1: HERO */}
      <section className="mx-auto max-w-6xl px-4 pt-10 pb-12 sm:px-6 sm:pt-14">
        <div className="grid items-center gap-8 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/80 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-950">
              <FiSun className="h-3.5 w-3.5 text-amber-600" />
              Rooftop Solar Monitoring, Bill Audit & Reports
            </span>

            <h1 className="mt-4 text-3xl font-bold tracking-tight text-slate-900 sm:text-5xl sm:leading-[1.12]">
              Track solar output, audit DISCOM export bills, and catch dips early.
            </h1>

            <p className="mt-4 max-w-2xl text-sm leading-relaxed text-slate-600 sm:text-base">
              SolarGuard AI helps rooftop solar owners compare actual generation against
              physics-based expectations, flag monthly export mismatches beyond 5%, inspect
              warranty curves, and export clean CSV or printable audit reports.
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Link
                to={isAuthenticated ? '/dashboard' : '/login'}
                className="inline-flex items-center gap-2 rounded-xl border border-amber-400/90 bg-amber-200/85 px-5 py-3 text-sm font-semibold text-amber-950 transition-colors hover:bg-amber-300/80"
              >
                <span>{isAuthenticated ? 'Open Solar Dashboard' : 'Get Started / Login'}</span>
                <FiArrowRight className="h-4 w-4" />
              </Link>

              {!isAuthenticated && (
                <Link
                  to="/register"
                  className="inline-flex items-center gap-2 rounded-xl border border-stone-300 bg-white px-5 py-3 text-sm font-semibold text-slate-800 transition-colors hover:bg-stone-50"
                >
                  <span>Create Account</span>
                </Link>
              )}

              {isAuthenticated && (
                <Link
                  to="/reports"
                  className="inline-flex items-center gap-2 rounded-xl border border-stone-300 bg-white px-5 py-3 text-sm font-semibold text-slate-800 transition-colors hover:bg-stone-50"
                >
                  <FiFileText className="h-4 w-4 text-amber-700" />
                  <span>View Reports</span>
                </Link>
              )}
            </div>

            <div className="mt-7 grid grid-cols-3 gap-3 border-t border-stone-200/80 pt-5 text-xs">
              <div>
                <p className="font-bold text-slate-900 sm:text-sm">&lt; 75% Rule</p>
                <p className="text-slate-500">Low-output detection</p>
              </div>
              <div>
                <p className="font-bold text-slate-900 sm:text-sm">±5% Band</p>
                <p className="text-slate-500">DISCOM export check</p>
              </div>
              <div>
                <p className="font-bold text-slate-900 sm:text-sm">CSV + Print</p>
                <p className="text-slate-500">Ready audit exports</p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5">
            <SolarHeroClipart />
          </div>
        </div>
      </section>

      {/* SECTION 2: INTERACTIVE SOLAR & BILL SIMULATOR */}
      <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="rounded-2xl border border-stone-200/90 bg-white p-6 shadow-2xs sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-amber-800">
                <FiZap className="h-3.5 w-3.5" />
                Interactive Quick Calculator
              </span>
              <h2 className="mt-1 text-xl font-bold text-slate-900 sm:text-2xl">
                Preview Expected Output & Export Variance
              </h2>
            </div>
            <span className="rounded-full border border-stone-200 bg-stone-50 px-3 py-1 text-xs text-slate-600">
              PR Baseline: {SOLAR_DEFAULTS.PERFORMANCE_RATIO}
            </span>
          </div>

          <div className="mt-6 grid gap-6 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-7">
              <div>
                <div className="flex justify-between text-xs font-medium text-slate-700">
                  <span>System Capacity</span>
                  <span className="font-semibold text-slate-900">{systemKw} kW</span>
                </div>
                <input
                  type="range"
                  min="1"
                  max="25"
                  step="0.5"
                  value={systemKw}
                  onChange={(e) => setSystemKw(Number(e.target.value))}
                  className="mt-1.5 w-full cursor-pointer accent-amber-600"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Daily Irradiance (kWh/m²)
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="10"
                    step="0.1"
                    value={irradiance}
                    onChange={(e) => setIrradiance(Number(e.target.value) || 0)}
                    className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-xs text-slate-900 outline-none focus:border-amber-600"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Tariff Rate (₹ / unit)
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="25"
                    step="0.5"
                    value={tariff}
                    onChange={(e) => setTariff(Number(e.target.value) || 0)}
                    className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-xs text-slate-900 outline-none focus:border-amber-600"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Billed Export Units (kWh)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={billedExport}
                    onChange={(e) => setBilledExport(Number(e.target.value) || 0)}
                    className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-xs text-slate-900 outline-none focus:border-amber-600"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Estimated Export Units (kWh)
                  </label>
                  <input
                    type="number"
                    min="1"
                    step="1"
                    value={estimatedExport}
                    onChange={(e) => setEstimatedExport(Number(e.target.value) || 0)}
                    className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-xs text-slate-900 outline-none focus:border-amber-600"
                  />
                </div>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:col-span-5">
              <div className="rounded-xl border border-stone-200 bg-[#faf8f4] p-4">
                <p className="text-xs text-slate-500">Expected Daily Output</p>
                <p className="mt-1 text-xl font-bold text-slate-900">
                  {formatNumber(simMetrics.dailyExpected, 1)} kWh
                </p>
                <p className="mt-1 text-[11px] text-slate-600">
                  ~{formatNumber(simMetrics.monthlyExpected, 0)} kWh / 30 days
                </p>
              </div>

              <div className="rounded-xl border border-stone-200 bg-[#faf8f4] p-4">
                <p className="text-xs text-slate-500">Est. Monthly Value</p>
                <p className="mt-1 text-xl font-bold text-slate-900">
                  {formatRupees(simMetrics.monthlySavings)}
                </p>
                <p className="mt-1 text-[11px] text-slate-600">At ₹{tariff}/unit tariff</p>
              </div>

              <div className="rounded-xl border border-stone-200 bg-[#faf8f4] p-4 sm:col-span-2">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-xs text-slate-500">DISCOM Export Check (5% Rule)</p>
                    <p className="mt-1 text-base font-bold text-slate-900">
                      Variance: {formatPercent(simMetrics.variancePct, 1)}
                    </p>
                  </div>
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${
                      simMetrics.isMismatch
                        ? 'bg-amber-100 text-amber-950'
                        : 'bg-emerald-100 text-emerald-900'
                    }`}
                  >
                    {simMetrics.isMismatch ? 'Mismatch (>5%)' : 'Within 5%'}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 3: INTERACTIVE WORKFLOW EXPLORER & CORE MODULES */}
      <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="rounded-2xl border border-stone-200/90 bg-white p-6 shadow-2xs sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold text-slate-900 sm:text-2xl">
                How SolarGuard AI Works
              </h2>
              <p className="mt-1 text-xs text-slate-600 sm:text-sm">
                Click a module tab below to inspect how each part of your solar workspace operates.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              {WORKFLOW_TABS.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTabId(tab.id)}
                  className={`cursor-pointer rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
                    activeTabId === tab.id
                      ? 'border border-amber-400 bg-amber-100 text-amber-950'
                      : 'border border-stone-200 bg-stone-50 text-slate-700 hover:bg-stone-100'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-6 rounded-xl border border-amber-200/70 bg-[#fffdf8] p-5 sm:p-6">
            <span className="inline-block rounded-md bg-amber-100/80 px-2.5 py-0.5 text-[11px] font-semibold text-amber-950">
              {currentTab.badge}
            </span>
            <h3 className="mt-2.5 text-lg font-bold text-slate-900">{currentTab.title}</h3>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600 sm:text-sm">
              {currentTab.description}
            </p>
            <ul className="mt-4 space-y-2 text-xs text-slate-700 sm:text-sm">
              {currentTab.bullets.map((b) => (
                <li key={b} className="flex items-start gap-2">
                  <FiCheckCircle className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  <span>{b}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* 4 Pillar Cards */}
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-stone-200/80 p-4">
              <FiActivity className="h-5 w-5 text-amber-700" />
              <h4 className="mt-2.5 text-sm font-bold text-slate-900">Daily Log Tracking</h4>
              <p className="mt-1 text-xs text-slate-600">
                Log daily kWh and irradiance to catch sudden drops and gradual dust trends.
              </p>
            </div>

            <div className="rounded-xl border border-stone-200/80 p-4">
              <FiShield className="h-5 w-5 text-emerald-700" />
              <h4 className="mt-2.5 text-sm font-bold text-slate-900">DISCOM Export Audit</h4>
              <p className="mt-1 text-xs text-slate-600">
                Cross-check credited export units against estimates with a clear 5% tolerance rule.
              </p>
            </div>

            <div className="rounded-xl border border-stone-200/80 p-4">
              <FiBarChart2 className="h-5 w-5 text-amber-700" />
              <h4 className="mt-2.5 text-sm font-bold text-slate-900">Warranty & Trends</h4>
              <p className="mt-1 text-xs text-slate-600">
                Visualize recent generation bars and 10-year guaranteed output curves.
              </p>
            </div>

            <div className="rounded-xl border border-stone-200/80 p-4">
              <FiCpu className="h-5 w-5 text-emerald-700" />
              <h4 className="mt-2.5 text-sm font-bold text-slate-900">AI Helper & Reports</h4>
              <p className="mt-1 text-xs text-slate-600">
                Run record-grounded Q&A, parse bill text numbers, and download CSV or print reports.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 4: EXPANDED FOOTER */}
      <footer className="mt-8 border-t border-stone-300/80 bg-white">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
          <div className="grid gap-8 md:grid-cols-12">
            <div className="md:col-span-5">
              <div className="flex items-center gap-2">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-amber-100 text-amber-900">
                  <FiSun className="h-4 w-4" />
                </span>
                <span className="text-base font-bold text-slate-900">SolarGuard AI</span>
              </div>
              <p className="mt-3 text-xs leading-relaxed text-slate-600 sm:text-sm">
                Built to help rooftop solar users monitor daily generation, verify monthly
                DISCOM export credits, inspect warranty trajectories, and maintain clear
                audit records without expensive monitoring subscriptions.
              </p>
              <p className="mt-3 text-xs font-medium text-slate-500">
                Rooftop Solar Analytics & Export Audit · Bhopal, India
              </p>
            </div>

            <div className="md:col-span-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900">
                Workspace
              </h3>
              <ul className="mt-3 space-y-2 text-xs text-slate-600 sm:text-sm">
                <li>
                  <Link to="/" className="hover:text-slate-900">
                    Home Overview
                  </Link>
                </li>
                <li>
                  <Link to="/dashboard" className="hover:text-slate-900">
                    Solar Dashboard
                  </Link>
                </li>
                <li>
                  <Link to="/reports" className="hover:text-slate-900">
                    Audit Reports & CSV
                  </Link>
                </li>
                <li>
                  <Link to="/login" className="hover:text-slate-900">
                    Account Login
                  </Link>
                </li>
              </ul>
            </div>

            <div className="md:col-span-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900">
                Audit & Diagnostic Rules
              </h3>
              <ul className="mt-3 space-y-2 text-xs text-slate-600 sm:text-sm">
                <li>Expected Output: Capacity (kW) × Irradiance × PR</li>
                <li>Low-Output Flag: &lt; 75% of expected generation</li>
                <li>DISCOM Export Tolerance: ±5% mismatch threshold</li>
                <li>Projections beyond Year 1 are labeled as simulated</li>
              </ul>
            </div>
          </div>

          <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-stone-200 pt-6 text-xs text-slate-500 sm:flex-row">
            <p>© {new Date().getFullYear()} SolarGuard AI. All rights reserved.</p>
            <p>React · Node.js / Express · Deterministic & ML-Ready Solar Audit</p>
          </div>
        </div>
      </footer>
    </div>
  );
}