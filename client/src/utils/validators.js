export function isValidLatitude(lat) {
  const num = Number(lat);
  return !Number.isNaN(num) && num >= -90 && num <= 90;
}

export function isValidLongitude(lon) {
  const num = Number(lon);
  return !Number.isNaN(num) && num >= -180 && num <= 180;
}

export function isValidPincode(pincode) {
  return /^\d{6}$/.test(String(pincode || '').trim());
}

export function validatePlantForm(values) {
  const errors = {};

  if (!values.name || !values.name.trim()) {
    errors.name = 'Plant or rooftop label is required.';
  }

  const sizeKw = Number(values.systemSizeKw);
  if (Number.isNaN(sizeKw) || sizeKw <= 0) {
    errors.systemSizeKw = 'System size (kW) must be greater than 0.';
  }

  const hasCoords =
    values.lat !== '' &&
    values.lat !== undefined &&
    values.lon !== '' &&
    values.lon !== undefined;

  if (hasCoords) {
    if (!isValidLatitude(values.lat)) {
      errors.lat = 'Latitude must be between -90 and 90.';
    }
    if (!isValidLongitude(values.lon)) {
      errors.lon = 'Longitude must be between -180 and 180.';
    }
  } else if (!isValidPincode(values.pincode)) {
    errors.pincode = 'Enter a valid 6-digit pincode or latitude/longitude.';
  }

  const tariff = Number(values.tariffRatePerUnit);
  if (Number.isNaN(tariff) || tariff <= 0) {
    errors.tariffRatePerUnit = 'Tariff rate per unit must be greater than 0.';
  }

  return errors;
}

export function validateDailyLogForm(values) {
  const errors = {};

  if (!values.date) {
    errors.date = 'Date is required.';
  }

  const kwh = Number(values.actualKwh);
  if (values.actualKwh === '' || values.actualKwh === undefined || Number.isNaN(kwh) || kwh < 0) {
    errors.actualKwh = 'Actual generation (kWh) cannot be negative.';
  }

  return errors;
}