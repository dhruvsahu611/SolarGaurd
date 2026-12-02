const express = require('express');
const { readDb } = require('../data/store');
const { requireAuth } = require('../middleware/authMiddleware');
const { computePlantOverview } = require('../services/solarEngine');

const router = express.Router({ mergeParams: true });

const ML_SERVICE_URL = (process.env.ML_SERVICE_URL || 'http://127.0.0.1:8001').replace(/\/+$/, '');

async function fetchMlAdvice(payload) {
  try {
    const resp = await fetch(`${ML_SERVICE_URL}/advise`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(2500),
    });
    if (!resp.ok) return null;
    return await resp.json();
  } catch {
    return null;
  }
}

router.post('/extract-document', requireAuth, (req, res) => {
  const { rawText = '' } = req.body || {};
  const numbers = String(rawText).match(/\d+(?:\.\d+)?/g) || [];
  return res.json({
    extractedNumbers: numbers.map(Number),
    summary:
      numbers.length > 0
        ? `Found numeric tokens (${numbers.join(', ')}) in text. Confirm units and fields before saving.`
        : 'No clear numeric values found in text.',
  });
});

router.post('/assistant', requireAuth, async (req, res) => {
  const { question = '' } = req.body || {};
  const db = readDb();
  const plant = db.plants.find(
    (p) => p._id === req.params.plantId && p.userId === req.user.id
  );
  if (!plant) {
    return res.status(404).json({ message: 'Plant not found' });
  }

  const logs = db.logs.filter((l) => l.plantId === plant._id);
  const bills = db.bills.filter((b) => b.plantId === plant._id);
  const overview = computePlantOverview(plant, logs, bills);

  const qLower = String(question).toLowerCase();
  let answer = `Plant "${plant.name}" (${plant.systemSizeKw} kW) has ${logs.length} log(s), ${bills.length} bill audit(s), and ₹${overview.estimatedSavingsRs} estimated savings.`;

  if (qLower.includes('drop') || qLower.includes('low') || qLower.includes('fault')) {
    answer = overview.faultAlert.triggered
      ? `Deterministic check flagged ${overview.faultAlert.lowDaysCount} day(s) below 75% expected output. Check for dust/soiling, shading, or inverter string status.`
      : `No multi-day low-output fault triggered (${overview.faultAlert.lowDaysCount} low day(s) recorded).`;
  } else if (qLower.includes('clean') || qLower.includes('dust') || qLower.includes('soil')) {
    answer = `14-day trend shows ${overview.cleaningAlert.dropPct}% change (threshold: ${overview.cleaningAlert.thresholdPct}%). ${
      overview.cleaningAlert.triggered ? 'Panel cleaning is advised.' : 'No urgent cleaning alert triggered.'
    }`;
  } else if (qLower.includes('bill') || qLower.includes('export') || qLower.includes('discom')) {
    answer = `${overview.billsAuditedCount} bill(s) audited; ${overview.mismatchBillsCount} exceeded the 5% export credit mismatch tolerance.`;
  }

  const mlData = await fetchMlAdvice({
    question: String(question),
    plant: {
      name: plant.name,
      systemSizeKw: Number(plant.systemSizeKw) || 5,
      performanceRatio: Number(plant.performanceRatio) || 0.8,
      tariffRatePerUnit: Number(plant.tariffRatePerUnit) || 6.5,
      location: plant.location || plant.city || plant.pincode || 'Bhopal',
    },
    logs: logs.slice(0, 30).map((l) => ({
      date: l.date,
      actualKwh: Number(l.actualKwh) || 0,
      expectedKwh: Number(l.expectedKwh) || 0,
      irradiance: Number(l.irradiance) || 5.2,
    })),
    bills: bills.slice(0, 12).map((b) => ({
      monthLabel: b.monthLabel,
      billExportUnits: Number(b.billExportUnits) || 0,
      estimatedExportUnits: Number(b.estimatedExportUnits) || 0,
      mismatchPct: Number(b.mismatchPct) || 0,
      isMismatch: Boolean(b.isMismatch),
      billCreditAmount: Number(b.billCreditAmount) || 0,
    })),
  });

  if (mlData?.recommendation?.summaryAnswer) {
    answer = `${answer} ${mlData.recommendation.summaryAnswer}`;
  }

  return res.json({
    answer,
    mlAdvice: mlData || null,
  });
});

module.exports = router;