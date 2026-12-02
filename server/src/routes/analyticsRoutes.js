const express = require('express');
const { readDb } = require('../data/store');
const { requireAuth } = require('../middleware/authMiddleware');
const {
  computePlantOverview,
  computeApplianceWindow,
  computeWarrantyCurve,
} = require('../services/solarEngine');

const router = express.Router({ mergeParams: true });
router.use(requireAuth);

const ML_SERVICE_URL = (process.env.ML_SERVICE_URL || 'http://127.0.0.1:8001').replace(/\/+$/, '');

function findOwnedPlant(db, plantId, userId) {
  return db.plants.find((p) => p._id === plantId && p.userId === userId);
}

async function fetchMlForecast(plant, logs, bills) {
  try {
    const resp = await fetch(`${ML_SERVICE_URL}/advise`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        question: 'Tomorrow forecast and appliance window',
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
      }),
      signal: AbortSignal.timeout(2500),
    });
    if (!resp.ok) return null;
    return await resp.json();
  } catch {
    return null;
  }
}

router.get('/overview', (req, res) => {
  const db = readDb();
  const plant = findOwnedPlant(db, req.params.plantId, req.user.id);
  if (!plant) {
    return res.status(404).json({ message: 'Plant not found' });
  }
  const logs = db.logs.filter((l) => l.plantId === plant._id);
  const bills = db.bills.filter((b) => b.plantId === plant._id);
  return res.json({ data: computePlantOverview(plant, logs, bills) });
});

router.get('/appliance-window', async (req, res) => {
  const db = readDb();
  const plant = findOwnedPlant(db, req.params.plantId, req.user.id);
  if (!plant) {
    return res.status(404).json({ message: 'Plant not found' });
  }
  const logs = db.logs.filter((l) => l.plantId === plant._id);
  const bills = db.bills.filter((b) => b.plantId === plant._id);
  const baseWindow = computeApplianceWindow();
  const mlData = await fetchMlForecast(plant, logs, bills);

  if (mlData?.weather?.recommendedWindow) {
    return res.json({
      data: {
        ...baseWindow,
        recommendedWindow: mlData.weather.recommendedWindow,
        tomorrowForecast: {
          city: mlData.city,
          predictedTomorrowKwh: mlData.prediction?.predictedTomorrowKwh,
          tomorrowIrradianceKwhM2: mlData.weather.tomorrowIrradianceKwhM2,
          avgCloudCoverPct: mlData.weather.avgCloudCoverPct,
          maxRainProbPct: mlData.weather.maxRainProbPct,
          modelUsed: mlData.prediction?.modelUsed,
          actions: mlData.recommendation?.actions || [],
        },
      },
    });
  }

  return res.json({ data: baseWindow });
});

router.get('/warranty', (req, res) => {
  const db = readDb();
  const plant = findOwnedPlant(db, req.params.plantId, req.user.id);
  if (!plant) {
    return res.status(404).json({ message: 'Plant not found' });
  }
  return res.json({ data: computeWarrantyCurve(plant, 10) });
});

module.exports = router;