import { serverDb } from '../../../lib/db.js';
import { txt, list, level, phone } from '../../../lib/validate.js';

export const runtime = 'nodejs';
const fail = (message, status = 400, detail) => Response.json({ ok: false, message, detail }, { status });
const SOURCES = [['professional', 'professionals', 'photo_path'], ['provider', 'providers', 'logo_path']];

// Identifie le membre à partir de son jeton de connexion, puis retrouve son profil.
async function whoami(request, db) {
  const token = (request.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
  if (!token) return null;
  const { data, error } = await db.auth.getUser(token);
  if (error || !data?.user) return null;
  for (const [kind, table, media] of SOURCES) {
    const { data: row } = await db.from(table).select('*').eq('user_id', data.user.id).maybeSingle();
    if (row) return { kind, table, media, row };
  }
  return { none: true };
}

async function view(db, me) {
  const { admin_note, ...profile } = me.row;
  const path = profile[me.media];
  let photoUrl = null;
  if (path) photoUrl = (await db.storage.from('media').createSignedUrl(path, 3600)).data?.signedUrl ?? null;
  return { ok: true, kind: me.kind, profile, photoUrl };
}

async function handleGet(request) {
  const db = serverDb();
  const me = await whoami(request, db);
  if (!me) return fail('Session expirée. Reconnectez-vous.', 401);
  if (me.none) return fail('Aucun profil n’est lié à ce compte.', 404);
  return Response.json(await view(db, me));
}

async function handlePost(request) {
  const db = serverDb();
  const me = await whoami(request, db);
  if (!me) return fail('Session expirée. Reconnectez-vous.', 401);
  if (me.none) return fail('Aucun profil n’est lié à ce compte.', 404);

  let form;
  try { form = await request.formData(); } catch { return fail('Requête invalide.'); }
  const f = k => form.get(k);
  const wa = f('whatsapp') ? phone(f('whatsapp')) : null;
  if (f('whatsapp') && !wa) return fail('Numéro WhatsApp invalide.');

  let update;
  if (me.kind === 'professional') {
    if (!txt(f('full_name'), 120) || !txt(f('job_title'), 120) || !txt(f('city'), 80) || !txt(f('region'), 80)) return fail('Veuillez remplir tous les champs obligatoires.');
    update = { full_name: txt(f('full_name'), 120), job_title: txt(f('job_title'), 120), level: level(f('level')), skills: list(f('skills')),
      city: txt(f('city'), 80), region: txt(f('region'), 80), experience_years: Math.min(60, Math.max(0, parseInt(f('experience_years')) || 0)),
      bio: txt(f('bio'), 1500), whatsapp: wa };
  } else {
    if (!txt(f('company_name'), 160) || !txt(f('contact_name'), 120) || !txt(f('city'), 80) || !txt(f('region'), 80)) return fail('Veuillez remplir tous les champs obligatoires.');
    update = { company_name: txt(f('company_name'), 160), services: list(f('services')), city: txt(f('city'), 80), region: txt(f('region'), 80),
      description: txt(f('description'), 2000), contact_name: txt(f('contact_name'), 120), whatsapp: wa };
  }

  const file = f('photo');
  const oldPath = me.row[me.media];
  let newPath = null;
  if (file && typeof file === 'object' && file.size > 0) {
    if (!['image/webp', 'image/jpeg'].includes(file.type) || file.size > 1048576) return fail('Image refusée (WebP ou JPEG, 1 Mo maximum).');
    newPath = `${me.kind}/${crypto.randomUUID()}.${file.type === 'image/webp' ? 'webp' : 'jpg'}`;
    const { error } = await db.storage.from('media').upload(newPath, file, { contentType: file.type });
    if (error) return fail('Envoi de l’image impossible. Réessayez.', 500, error.message);
    update[me.media] = newPath;
  }

  const { data: row, error } = await db.from(me.table).update(update).eq('id', me.row.id).select('*').single();
  if (error) {
    if (newPath) await db.storage.from('media').remove([newPath]);
    return fail('Enregistrement impossible. Réessayez dans un instant.', 500, error.message);
  }
  if (newPath && oldPath) await db.storage.from('media').remove([oldPath]);
  return Response.json(await view(db, { ...me, row }));
}

const guard = fn => async request => {
  try { return await fn(request); } catch (e) {
    console.error('member failed', e);
    return fail('Erreur du serveur. Réessayez dans un instant.', 500, String(e?.message ?? ''));
  }
};
export const GET = guard(handleGet);
export const POST = guard(handlePost);
