// Montants en francs CFA : « 60000 » → « 60 000 FCFA », « 60000-80000 » → « 60 000 – 80 000 FCFA ».
// Un texte libre (« à négocier ») est laissé tel quel.
const NBSP = ' ';
const group = n => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, NBSP);
const toNumber = s => Number(String(s).replace(/[\s.,]/g, ''));

export function money(value) {
  const v = String(value ?? '').trim();
  if (!v) return null;
  const m = v.match(/^(\d[\d\s.,]*)(?:\s*(?:-|–|à|a)\s*(\d[\d\s.,]*))?\s*(?:fcfa|f\s*cfa|xaf|francs?(?:\s*cfa)?|f)?\.?$/i);
  if (!m) return v;
  const a = toNumber(m[1]);
  if (!Number.isFinite(a)) return v;
  if (m[2]) { const b = toNumber(m[2]); return `${group(a)} – ${group(b)}${NBSP}FCFA`; }
  return `${group(a)}${NBSP}FCFA`;
}

// Superficie : « 2 500 m² », ou en hectares à partir de 1 ha.
export function surface(m2) {
  const v = Number(m2);
  if (!Number.isFinite(v) || v <= 0) return null;
  if (v >= 10000) return `${String(Math.round((v / 10000) * 100) / 100).replace('.', ',')} ha`;
  return `${group(v)}${NBSP}m²`;
}
