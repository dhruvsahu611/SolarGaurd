const express = require('express');
const { readDb, writeDb } = require('../data/store');
const { requireAuth } = require('../middleware/authMiddleware');

const router = express.Router();
router.use(requireAuth);

router.get('/', (req, res) => {
  const db = readDb();
  const userPlants = db.plants.filter((p) => p.userId === req.user.id);
  return res.json({ data: userPlants });
});

router.post('/', (req, res) => {
  const {
    name,
    systemSizeKw,
    pincode = '',
    lat = null,
    lon = null,
    performanceRatio = 0.8,
    tariffRatePerUnit = 6.5,
    year1WarrantyPct = 97,
    annualDegradationPct = 0.5,
  } = req.body || {};

  if (!name || !systemSizeKw || Number(systemSizeKw) <= 0) {
    return res.status(400).json({ message: 'Valid plant name and positive systemSizeKw are required' });
  }

  const db = readDb();
  const plant = {
    _id: `plt_${Date.now()}`,
    userId: req.user.id,
    name: String(name).trim(),
    systemSizeKw: Number(systemSizeKw),
    pincode: String(pincode || '').trim(),
    lat: lat !== null && lat !== '' ? Number(lat) : null,
    lon: lon !== null && lon !== '' ? Number(lon) : null,
    performanceRatio: Number(performanceRatio) || 0.8,
    tariffRatePerUnit: Number(tariffRatePerUnit) || 6.5,
    year1WarrantyPct: Number(year1WarrantyPct) || 97,
    annualDegradationPct: Number(annualDegradationPct) || 0.5,
    createdAt: new Date().toISOString(),
  };

  db.plants.push(plant);
  writeDb(db);

  return res.status(201).json({ data: plant });
});

router.get('/:plantId', (req, res) => {
  const db = readDb();
  const plant = db.plants.find(
    (p) => p._id === req.params.plantId && p.userId === req.user.id
  );
  if (!plant) {
    return res.status(404).json({ message: 'Plant not found' });
  }
  return res.json({ data: plant });
});

router.delete('/:plantId', (req, res) => {
  const db = readDb();
  const beforeCount = db.plants.length;
  db.plants = db.plants.filter(
    (p) => !(p._id === req.params.plantId && p.userId === req.user.id)
  );
  if (db.plants.length === beforeCount) {
    return res.status(404).json({ message: 'Plant not found' });
  }
  db.logs = db.logs.filter((l) => l.plantId !== req.params.plantId);
  db.bills = db.bills.filter((b) => b.plantId !== req.params.plantId);
  writeDb(db);
  return res.json({ message: 'Plant deleted' });
});

module.exports = router;