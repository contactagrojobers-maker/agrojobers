export const txt = (v, max) => String(v ?? '').trim().slice(0, max);
export const list = v => txt(v, 300).split(',').map(s => s.trim()).filter(Boolean).slice(0, 12);
const LEVELS = ['ouvrier', 'technicien', 'ingenieur', 'autre'];
export const level = v => (LEVELS.includes(v) ? v : 'autre');
export const phone = v => {
  const n = String(v ?? '').replace(/[\s.-]/g, '').replace(/^\+?237/, '');
  return /^[26]\d{8}$/.test(n) ? `+237 ${n.slice(0, 3)} ${n.slice(3, 6)} ${n.slice(6)}` : null;
};
const CONTRACTS = ['CDI', 'CDD', 'Saisonnier', 'Stage', 'Prestation'];
export const contract = v => (CONTRACTS.includes(v) ? v : null);
export const isoDate = v => (/^\d{4}-\d{2}-\d{2}$/.test(String(v ?? '')) ? String(v) : null);
