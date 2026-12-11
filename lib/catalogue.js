import { publicDb, serverDb } from './db.js';

export const WA = process.env.NEXT_PUBLIC_ADMIN_WHATSAPP || '237675998580';
export const wa = text => `https://wa.me/${WA}?text=${encodeURIComponent(text)}`;
export const initials = name => name.split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase();
export const LEVELS = { ouvrier: 'Ouvrier', technicien: 'Technicien', ingenieur: 'Ingénieur', autre: 'Autre' };
export const REGIONS = ['Adamaoua', 'Centre', 'Est', 'Extrême-Nord', 'Littoral', 'Nord', 'Nord-Ouest', 'Ouest', 'Sud', 'Sud-Ouest'];

async function signed(paths) {
  const clean = paths.filter(Boolean);
  if (!clean.length) return {};
  const { data } = await serverDb().storage.from('media').createSignedUrls(clean, 3600);
  return Object.fromEntries((data ?? []).map(d => [d.path, d.signedUrl]));
}

const DOMAINS = [
  ['cacao', /cacao|plantation/i, 'Cacao'],
  ['elevage', /élevage|elevage|avicol|volaill|poul|pondeuse|cheptel|bovin|porc|ovin|caprin|aviculteur|animal|vétérin|veterin/i, 'Élevage'],
  ['mecanisation', /tracteur|mécanis|mecanis|engin|conduct/i, 'Mécanisation'],
  ['transformation', /transform|conditionn|transport|logisti/i, 'Transformation'],
  ['maraichage', /défrich|defrich|sarcl|désherb|desherb|nettoy|maraîch|maraich|légume|legume|tomate|vivri|récolte|recolte|culture|palmier|palmeraie|huile|manioc|plantain|banane|maïs|mais\b|irrigation|hectare/i, 'Maraîchage'],
  ['conseil', /conseil|ingénieur|ingenieur|agronom|formation|analyste|donn/i, 'Conseil agricole'],
];
// Illustration du domaine d'activité (jamais présentée comme la photo d'une personne).
export const domainFor = (...parts) => {
  const text = parts.flat().filter(Boolean).join(' ');
  const d = DOMAINS.find(([, re]) => re.test(text));
  return d ? { slug: d[0], label: d[2] } : null;
};

const safe = v => String(v ?? '').replace(/[%,()*\\]/g, ' ').trim().slice(0, 60);

async function list(view, columns, { q, region, city, level, levelColumn, kind, tasks, limit = 60 } = {}) {
  let query = publicDb().from(view).select('*').order('created_at', { ascending: false }).limit(limit);
  if (REGIONS.includes(region)) query = query.eq('region', region);
  if (levelColumn && Object.keys(LEVELS).includes(level)) query = query.eq(levelColumn, level);
  if (kind) query = query.eq('kind', kind);
  if (tasks === '1') query = query.eq('available_for_tasks', true);
  const c = safe(city);
  if (c) query = query.ilike('city', `%${c}%`);
  const s = safe(q);
  if (s) query = query.or(columns.map(col => `${col}.ilike.%${s}%`).join(','));
  const { data } = await query;
  return data ?? [];
}

// Notes moyennes (avis validés) pour une liste de cartes : { id: { avg, count } }
async function ratings(kind, ids) {
  if (!ids.length) return {};
  const { data } = await publicDb().from('public_ratings').select('target_id, avg_rating, review_count').eq('target_kind', kind).in('target_id', ids);
  return Object.fromEntries((data ?? []).map(r => [r.target_id, { avg: Number(r.avg_rating), count: r.review_count }]));
}

// Profils dont un diplôme a été vérifié par l'équipe : { id: true }
async function verified(kind, ids) {
  if (!ids.length) return {};
  const { data } = await publicDb().from('public_verified').select('owner_id').eq('owner_kind', kind).in('owner_id', ids);
  return Object.fromEntries((data ?? []).map(r => [r.owner_id, true]));
}

export async function listPros(opts) {
  const rows = await list('public_professionals', ['full_name', 'job_title'], { ...opts, levelColumn: 'level' });
  const urls = await signed(rows.map(r => r.photo_path));
  const rt = await ratings('professional', rows.map(r => r.id));
  const vf = await verified('professional', rows.map(r => r.id));
  return rows.map(r => ({ ...r, photo: urls[r.photo_path], rating: rt[r.id], verified: vf[r.id] }));
}
export async function listProviders(opts) {
  const rows = await list('public_providers', ['company_name', 'description'], opts);
  const urls = await signed(rows.map(r => r.logo_path));
  const rt = await ratings('provider', rows.map(r => r.id));
  const vf = await verified('provider', rows.map(r => r.id));
  return rows.map(r => ({ ...r, photo: urls[r.logo_path], rating: rt[r.id], verified: vf[r.id] }));
}
export async function listOffers(opts) {
  const rows = await list('public_job_offers', ['title', 'description'], { ...opts, levelColumn: 'wanted_level', kind: 'job' });
  const rt = await ratings('employer', rows.map(r => r.employer_id).filter(Boolean));
  return rows.map(r => ({ ...r, rating: rt[r.employer_id] }));
}

export const listTasks = opts => list('public_job_offers', ['title', 'description', 'task_type'], { ...opts, kind: 'task' });
