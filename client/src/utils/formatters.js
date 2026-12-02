export function formatNumber(value, decimals = 1) {
  const num = Number(value);
  if (Number.isNaN(num)) return '0';
  return num.toFixed(decimals);
}

export function formatRupees(amount) {
  const num = Number(amount);
  if (Number.isNaN(num)) return '₹0';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(num);
}

export function formatPercent(value, decimals = 1) {
  const num = Number(value);
  if (Number.isNaN(num)) return '0%';
  return `${num.toFixed(decimals)}%`;
}

export function formatDateShort(dateInput) {
  if (!dateInput) return '-';
  const date = new Date(dateInput);
  if (Number.isNaN(date.getTime())) return String(dateInput);
  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}