const express = require('express');
const { readDb, writeDb } = require('../data/store');
const { requireAuth } = require('../middleware/authMiddleware');
const { round2 } = require('../services/solarEngine');

const router = express.Router({ mergeParams: true });
router.use(requireAuth);

function findOwnedPlant(db, plantId, userId) {
  return db.plants.find((p) => p._id === plantId && p.userId === userId);
}

router.get('/', (req, res) => {
  const db = readDb();
  const plant = findOwnedPlant(db, req.params.plantId, req.user.id);
  if (!plant) {
    return res.status(404).json({ message: 'Plant not found' });
  }
  const bills = db.bills.filter((b) => b.plantId === plant._id);
  return res.json({ data: bills });
});

router.post('/', (req, res) => {
  const {
    monthLabel,
    billExportUnits,
    estimatedExportUnits,
    billCreditAmount = 0,
  } = req.body || {};

  const billed = Number(billExportUnits);
  const estimated = Number(estimatedExportUnits);

  if (!monthLabel || Number.isNaN(billed) || billed < 0 || Number.isNaN(estimated) || estimated <= 0) {
    return res.status(400).json({
      message: 'Valid monthLabel, non-negative billExportUnits, and positive estimatedExportUnits are required',
    });
  }

  const db = readDb();
  const plant = findOwnedPlant(db, req.params.plantId, req.user.id);
  if (!plant) {
    return res.status(404).json({ message: 'Plant not found' });
  }

  const mismatchPct = round2(((estimated - billed) / estimated) * 100);
  const isMismatch = Math.abs(mismatchPct) > 5;

  const billEntry = {
    _id: `bill_${Date.now()}`,
    plantId: plant._id,
    monthLabel: String(monthLabel).trim(),
    billExportUnits: round2(billed),
    estimatedExportUnits: round2(estimated),
    billCreditAmount: round2(billCreditAmount),
    mismatchPct,
    isMismatch,
    tolerancePct: 5,
    createdAt: new Date().toISOString(),
  };

  db.bills.push(billEntry);
  writeDb(db);

  return res.status(201).json({ data: billEntry });
});

module.exports = router;