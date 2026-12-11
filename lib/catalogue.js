import { publicDb, serverDb } from './db.js';

export const WA = process.env.NEXT_PUBLIC_ADMIN_WHATSAPP || '237675998580';
export const wa = text => `https://wa.me/${WA}?text=${encodeURIComponent(text)}`;
export const initials = name => name.split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase();
export const REGIONS = ['Adamaoua', 'Centre', 'Est', 'Extrême-Nord', 'Littoral', 'Nord', 'Nord-Ouest', 'Ouest', 'Sud', 'Sud-Ouest'];

async function signed(paths) {
  const clean = paths.filter(Boolean);
  if (!clean.length) return {};
  const { data } = await serverDb().storage.from('media').createSignedUrls(clean, 3600);
  return Object.fromEntries((data ?? []).map(d => [d.path, d.signedUrl]));
}

const safe = v => String(v ?? '').replace(/[%,()*\\]/g, ' ').trim().slice(0, 60);

async function list(view, columns, { q, region, limit = 60 } = {}) {
  let query = publicDb().from(view).select('*').order('created_at', { ascending: false }).limit(limit);
  if (REGIONS.includes(region)) query = query.eq('region', region);
  const s = safe(q);
  if (s) query = query.or(columns.map(c => `${c}.ilike.%${s}%`).join(','));
  const { data } = await query;
  return data ?? [];
}

export async function listPros(opts) {
  const rows = await list('public_professionals', ['full_name', 'job_title', 'city'], opts);
  const urls = await signed(rows.map(r => r.photo_path));
  return rows.map(r => ({ ...r, photo: urls[r.photo_path] }));
}
export async function listProviders(opts) {
  const rows = await list('public_providers', ['company_name', 'description', 'city'], opts);
  const urls = await signed(rows.map(r => r.logo_path));
  return rows.map(r => ({ ...r, photo: urls[r.logo_path] }));
}
export const listOffers = opts => list('public_job_offers', ['title', 'description', 'city'], opts);
