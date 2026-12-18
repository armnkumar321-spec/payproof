// Display helpers (safe to use in server and client components).

export function rupees(n) {
  if (n === null || n === undefined || Number.isNaN(Number(n))) return '—';
  return '₹' + Number(n).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function indianDateTime(value) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).format(d);
}

export function sampleLabel(source) {
  if (!source?.startsWith('sample:')) return null;
  return { genuine: 'Sample: asli', edited: 'Sample: amount edited', fake: 'Sample: fake' }[source.slice(7)] || 'Sample';
}
