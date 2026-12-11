import { serverDb } from '../../../lib/db.js';

export const runtime = 'nodejs';

const LEVELS = ['ouvrier', 'technicien', 'ingenieur', 'autre'];
const txt = (v, max) => String(v ?? '').trim().slice(0, max);
const list = v => txt(v, 300).split(',').map(s => s.trim()).filter(Boolean).slice(0, 12);
const level = v => (LEVELS.includes(v) ? v : 'autre');
const phone = v => {
  const n = String(v ?? '').replace(/[\s.-]/g, '').replace(/^\+?237/, '');
  return /^[26]\d{8}$/.test(n) ? `+237 ${n.slice(0, 3)} ${n.slice(3, 6)} ${n.slice(6)}` : null;
};
const fail = (message, status = 400) => Response.json({ ok: false, message }, { status });

async function turnstileOk(token, ip) {
  if (!process.env.TURNSTILE_SECRET_KEY) return true; // désactivé tant que non configuré
  if (!token) return false;
  const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
    method: 'POST',
    body: new URLSearchParams({ secret: process.env.TURNSTILE_SECRET_KEY, response: token, remoteip: ip }),
  });
  return (await res.json()).success === true;
}

export async function POST(request) {
  let form;
  try { form = await request.formData(); } catch { return fail('Requête invalide.'); }
  if (form.get('website')) return Response.json({ ok: true }); // piège à robots : on fait semblant

  const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? '';
  if (!(await turnstileOk(form.get('cf-turnstile-response'), ip))) return fail('Vérification anti-robot échouée. Réessayez.');

  const kind = form.get('kind');
  const db = serverDb();
  const f = k => form.get(k);
  const tel = phone(f('phone'));
  if (!tel) return fail('Numéro invalide. Format attendu : +237 6XX XXX XXX.');
  const wa = f('whatsapp') ? phone(f('whatsapp')) : null;
  if (f('whatsapp') && !wa) return fail('Numéro WhatsApp invalide.');

  // Photo ou logo : WebP/JPEG, 1 Mo maximum, envoyé par le serveur.
  let mediaPath = null;
  const file = form.get('photo');
  if (file && typeof file === 'object' && file.size > 0) {
    if (!['image/webp', 'image/jpeg'].includes(file.type) || file.size > 1048576) return fail('Image refusée (WebP ou JPEG, 1 Mo maximum).');
    mediaPath = `${kind}/${crypto.randomUUID()}.${file.type === 'image/webp' ? 'webp' : 'jpg'}`;
    const { error } = await db.storage.from('media').upload(mediaPath, file, { contentType: file.type });
    if (error) return fail('Envoi de l’image impossible. Réessayez.', 500);
  }

  let table, row;
  if (kind === 'professional') {
    if (!txt(f('full_name'), 120) || !txt(f('job_title'), 120) || !txt(f('city'), 80) || !txt(f('region'), 80)) return fail('Veuillez remplir tous les champs obligatoires.');
    table = 'professionals';
    row = { full_name: txt(f('full_name'), 120), job_title: txt(f('job_title'), 120), level: level(f('level')), skills: list(f('skills')),
      city: txt(f('city'), 80), region: txt(f('region'), 80), experience_years: Math.min(60, Math.max(0, parseInt(f('experience_years')) || 0)),
      bio: txt(f('bio'), 1500), phone: tel, whatsapp: wa, photo_path: mediaPath };
  } else if (kind === 'provider') {
    if (!txt(f('company_name'), 160) || !txt(f('contact_name'), 120) || !txt(f('city'), 80) || !txt(f('region'), 80)) return fail('Veuillez remplir tous les champs obligatoires.');
    table = 'providers';
    row = { company_name: txt(f('company_name'), 160), services: list(f('services')), city: txt(f('city'), 80), region: txt(f('region'), 80),
      description: txt(f('description'), 2000), contact_name: txt(f('contact_name'), 120), phone: tel, whatsapp: wa, logo_path: mediaPath };
  } else if (kind === 'offer') {
    if (!txt(f('title'), 160) || !txt(f('description'), 3000) || !txt(f('region'), 80) || !txt(f('employer_name'), 120)) return fail('Veuillez remplir tous les champs obligatoires.');
    table = 'job_offers';
    row = { title: txt(f('title'), 160), wanted_level: level(f('wanted_level')), description: txt(f('description'), 3000),
      city: txt(f('city'), 80) || null, region: txt(f('region'), 80), employer_name: txt(f('employer_name'), 120), employer_phone: tel };
  } else if (kind === 'contact') {
    if (!['professional', 'provider'].includes(f('target_kind')) || !txt(f('target_id'), 40) || !txt(f('requester_name'), 120)) return fail('Demande incomplète.');
    table = 'contact_requests';
    row = { target_kind: f('target_kind'), target_id: f('target_id'), requester_name: txt(f('requester_name'), 120), requester_phone: tel, message: txt(f('message'), 1000) };
  } else return fail('Type de formulaire inconnu.');

  const { error } = await db.from(table).insert(row);
  if (error) return fail('Enregistrement impossible. Réessayez dans un instant.', 500);
  return Response.json({ ok: true });
}
