function round2(num) {
  return Number((Number(num) || 0).toFixed(2));
}

function computeExpectedDailyKwh(plant, irradianceKwhPerM2 = 5.2) {
  const sizeKw = Number(plant.systemSizeKw) || 0;
  const pr = Number(plant.performanceRatio) || 0.8;
  return round2(sizeKw * irradianceKwhPerM2 * pr);
}

function computePlantOverview(plant, logs = [], bills = []) {
  const sortedLogs = [...logs].sort((a, b) => String(b.date).localeCompare(String(a.date)));

  const totalActualKwh = round2(
    sortedLogs.reduce((acc, item) => acc + (Number(item.actualKwh) || 0), 0)
  );
  const totalExpectedKwh = round2(
    sortedLogs.reduce(
      (acc, item) => acc + (Number(item.expectedKwh) || computeExpectedDailyKwh(plant, item.irradiance || 5.2)),
      0
    )
  );

  const lowDaysCount = sortedLogs.filter((item) => {
    const exp = Number(item.expectedKwh) || computeExpectedDailyKwh(plant, item.irradiance || 5.2);
    const act = Number(item.actualKwh) || 0;
    return exp > 0 && act / exp < 0.75;
  }).length;

  const faultAlert = {
    triggered: lowDaysCount >= 3,
    lowDaysCount,
    thresholdRatio: 0.75,
    minDaysRequired: 3,
  };

  const windowLogs = sortedLogs.slice(0, 14);
  let soilingDropPct = 0;
  if (windowLogs.length >= 2) {
    const oldestInWindow = Number(windowLogs[windowLogs.length - 1].actualKwh) || 0;
    const latestInWindow = Number(windowLogs[0].actualKwh) || 0;
    if (oldestInWindow > 0) {
      soilingDropPct = round2(((oldestInWindow - latestInWindow) / oldestInWindow) * 100);
    }
  }

  const cleaningAlert = {
    triggered: soilingDropPct >= 8,
    windowDays: 14,
    dropPct: soilingDropPct,
    thresholdPct: 8,
  };

  const tariff = Number(plant.tariffRatePerUnit) || 6.5;
  const estimatedSavingsRs = round2(totalActualKwh * tariff);

  const mismatchBillsCount = bills.filter((b) => Boolean(b.isMismatch)).length;

  return {
    plantId: plant._id,
    totalActualKwh,
    totalExpectedKwh,
    estimatedSavingsRs,
    tariffRatePerUnit: tariff,
    faultAlert,
    cleaningAlert,
    billsAuditedCount: bills.length,
    mismatchBillsCount,
  };
}

function computeApplianceWindow() {
  return {
    recommendedWindow: '11:30 AM – 2:30 PM',
    basis: 'Peak daylight solar irradiance window (deterministic schedule baseline)',
    suggestedLoads: ['Washing Machine', 'Water Pump', 'Water Heater / Heavy Daylight Load'],
  };
}

function computeWarrantyCurve(plant, years = 10) {
  const year1 = Number(plant.year1WarrantyPct) || 97;
  const annualDeg = Number(plant.annualDegradationPct) || 0.5;
  const curve = [];

  for (let yr = 1; yr <= years; yr += 1) {
    const guaranteedPct = Math.max(0, round2(year1 - (yr - 1) * annualDeg));
    curve.push({
      year: yr,
      guaranteedOutputPct: guaranteedPct,
      simulated: yr > 1,
    });
  }

  return {
    year1WarrantyPct: year1,
    annualDegradationPct: annualDeg,
    simulatedNote: 'Years beyond Year 1 are deterministic projections from warranty parameters',
    curve,
  };
}

module.exports = {
  round2,
  computeExpectedDailyKwh,
  computePlantOverview,
  computeApplianceWindow,
  computeWarrantyCurve,
};