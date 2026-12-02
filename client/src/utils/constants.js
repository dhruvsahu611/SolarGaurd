export const STORAGE_KEYS = {
  TOKEN: 'solarguard_token',
  USER: 'solarguard_user',
  ACTIVE_PLANT_ID: 'solarguard_active_plant_id',
};

export const SOLAR_DEFAULTS = {
  PERFORMANCE_RATIO: 0.8,
  SUDDEN_DROP_THRESHOLD_RATIO: 0.75, // < 75% of expected (within 70-80% range)
  SUDDEN_DROP_MIN_DAYS: 3,
  SOILING_WINDOW_DAYS: 14,
  SOILING_DECLINE_THRESHOLD: 0.08, // ~8% steady decline (within 5-10% range)
  DISCOM_MISMATCH_TOLERANCE_PCT: 5,
  YEAR_1_WARRANTY_PCT: 97,
  ANNUAL_DEGRADATION_PCT: 0.5,
};

export const DATA_LABELS = {
  REAL_DATA: 'Measured / Real Data',
  SIMULATED_DATA: 'Simulated / Synthetic Projection',
};