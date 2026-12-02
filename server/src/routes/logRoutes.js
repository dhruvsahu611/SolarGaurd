const express = require('express');
const { readDb, writeDb } = require('../data/store');
const { requireAuth } = require('../middleware/authMiddleware');
const { computeExpectedDailyKwh, round2 } = require('../services/solarEngine');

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
  const logs = db.logs.filter((l) => l.plantId === plant._id);
  return res.json({ data: logs });
});

router.post('/', (req, res) => {
  const { date, actualKwh, irradiance = 5.2 } = req.body || {};

  if (!date || actualKwh === undefined || Number(actualKwh) < 0) {
    return res.status(400).json({ message: 'Valid date and non-negative actualKwh are required' });
  }

  const db = readDb();
  const plant = findOwnedPlant(db, req.params.plantId, req.user.id);
  if (!plant) {
    return res.status(404).json({ message: 'Plant not found' });
  }

  const irrVal = Number(irradiance) > 0 ? Number(irradiance) : 5.2;
  const expectedKwh = computeExpectedDailyKwh(plant, irrVal);

  const logEntry = {
    _id: `log_${Date.now()}`,
    plantId: plant._id,
    date: String(date).slice(0, 10),
    actualKwh: round2(actualKwh),
    expectedKwh,
    irradiance: round2(irrVal),
    createdAt: new Date().toISOString(),
  };

  db.logs.push(logEntry);
  writeDb(db);

  return res.status(201).json({ data: logEntry });
});

router.delete('/:logId', (req, res) => {
  const db = readDb();
  const plant = findOwnedPlant(db, req.params.plantId, req.user.id);
  if (!plant) {
    return res.status(404).json({ message: 'Plant not found' });
  }

  const before = db.logs.length;
  db.logs = db.logs.filter(
    (l) => !(l._id === req.params.logId && l.plantId === plant._id)
  );
  if (db.logs.length === before) {
    return res.status(404).json({ message: 'Log not found' });
  }

  writeDb(db);
  return res.json({ message: 'Log deleted' });
});

module.exports = router;