const express = require('express');
const cors = require('cors');
require('dotenv').config();

const authRoutes = require('./routes/authRoutes');
const plantRoutes = require('./routes/plantRoutes');
const logRoutes = require('./routes/logRoutes');
const billRoutes = require('./routes/billRoutes');
const analyticsRoutes = require('./routes/analyticsRoutes');
const aiRoutes = require('./routes/aiRoutes');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(
  cors({
    origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
    credentials: true,
  })
);
app.use(express.json());

app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'solarguard-server',
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/auth', authRoutes);

// Nested plant routes before /api/plants
app.use('/api/plants/:plantId/logs', logRoutes);
app.use('/api/plants/:plantId/bills', billRoutes);
app.use('/api/plants/:plantId/analytics', analyticsRoutes);
app.use('/api/plants/:plantId/ai', aiRoutes);
app.use('/api/plants', plantRoutes);

app.use('/api/ai', aiRoutes);

app.use((err, req, res, next) => {
  console.error(err);
  res.status(err.status || 500).json({
    message: err.message || 'Internal server error',
  });
});

app.listen(PORT, () => {
  console.log(`SolarGuard server running on http://localhost:${PORT}`);
});