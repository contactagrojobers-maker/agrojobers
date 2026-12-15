import { serverDb } from '../../../lib/db.js';
import { txt, list, level, phone, contract, isoDate } from '../../../lib/validate.js';
import { summary } from '../../../lib/referral.js';

export const runtime = 'nodejs';
const fail = (message, status = 400, detail) => Response.json({ ok: false, message, detail }, { status });
const SOURCES = [['professional', 'professionals', 'photo_path'], ['provider', 'providers', 'logo_path'], ['employer', 'employers', 'logo_path']];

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
  const photoUrl = path ? (await db.storage.from('media').createSignedUrl(path, 3600)).data?.signedUrl ?? null : null;
  let offers = null;
  if (me.kind === 'employer') {
    const { data } = await db.from('job_offers').select('id, title, status, created_at, city, region, contract_type, deadline, closed_at, expires_at, kind, task_type')
      .eq('employer_id', me.row.id).order('created_at', { ascending: false });
    offers = data ?? [];
  }
  let docs = null;
  if (me.kind !== 'employer') {
    const { data } = await db.from('member_documents').select('id, kind, title, status, file_path, created_at')
      .eq('owner_kind', me.kind).eq('owner_id', me.row.id).order('created_at', { ascending: false });
    const urls = (data ?? []).length ? (await db.storage.from('media').createSignedUrls(data.map(d => d.file_path), 3600)).data ?? [] : [];
    const byPath = Object.fromEntries(urls.map(u => [u.path, u.signedUrl]));
    docs = (data ?? []).map(({ file_path, ...d }) => ({ ...d, url: byPath[file_path] ?? null }));
  }
  let referral = null;
  try { if (profile.referral_code) referral = await summary(db, me.kind, me.row.id, profile.referral_code); } catch { /* SQL 0010 pas encore exécuté */ }
  return { ok: true, kind: me.kind, profile, photoUrl, offers, docs, referral };
}

async function handleGet(request) {
  const db = serverDb();
  const me = await whoami(request, db);
  if (!me) return fail('Session expirée. Reconnectez-vous.', 401);
  if (me.none) return fail('Aucun profil n’est lié à ce compte.', 404);
  return Response.json(await view(db, me));
}

async function offerCreate(db, me, f) {
  if (!txt(f('title'), 160) || !txt(f('description'), 3000) || !txt(f('region'), 80)) return fail('Veuillez remplir le poste, la région et la description.');
  const { error } = await db.from('job_offers').insert({
    employer_id: me.row.id, employer_name: me.row.name, employer_phone: me.row.phone,
    title: txt(f('title'), 160), wanted_level: level(f('wanted_level')), description: txt(f('description'), 3000),
    city: txt(f('city'), 80) || null, region: txt(f('region'), 80), contract_type: contract(f('contract_type')),
    salary: txt(f('salary'), 80) || null, deadline: isoDate(f('deadline')),
    status: me.row.trusted ? 'approved' : 'pending',
    kind: f('offer_kind') === 'task' ? 'task' : 'job', task_type: f('offer_kind') === 'task' ? txt(f('task_type'), 60) || null : null,
  });
  if (error) return fail('Publication impossible. Réessayez dans un instant.', 500, error.message);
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
  const action = f('action') || 'profile';

  if (me.kind !== 'employer' && action === 'doc_add') {
    const kind = f('doc_kind') === 'diploma' ? 'diploma' : 'work';
    const title = txt(f('doc_title'), 120);
    const file = f('doc_file');
    if (title.length < 2) return fail('Donnez un titre (par exemple « Licence en agronomie » ou « Plantation de cacao à Mbalmayo »).');
    if (!file || typeof file !== 'object' || !file.size) return fail('Choisissez une image.');
    if (!['image/webp', 'image/jpeg'].includes(file.type) || file.size > 1048576) return fail('Image refusée (WebP ou JPEG, 1 Mo maximum).');
    const { count } = await db.from('member_documents').select('*', { count: 'exact', head: true }).eq('owner_kind', me.kind).eq('owner_id', me.row.id).eq('kind', kind);
    if ((count ?? 0) >= (kind === 'diploma' ? 5 : 8)) return fail(kind === 'diploma' ? 'Vous avez atteint la limite de 5 diplômes.' : 'Vous avez atteint la limite de 8 réalisations. Supprimez-en une pour en ajouter.');
    const path = `docs/${me.kind}/${crypto.randomUUID()}.${file.type === 'image/webp' ? 'webp' : 'jpg'}`;
    const up = await db.storage.from('media').upload(path, file, { contentType: file.type });
    if (up.error) return fail('Envoi de l’image impossible. Réessayez.', 500, up.error.message);
    const { error } = await db.from('member_documents').insert({ owner_kind: me.kind, owner_id: me.row.id, kind, title, file_path: path });
    if (error) { await db.storage.from('media').remove([path]); return fail('Enregistrement impossible. Réessayez.', 500, error.message); }
    return Response.json(await view(db, me));
  }
  if (me.kind !== 'employer' && action === 'doc_delete') {
    const { data: doc } = await db.from('member_documents').select('id, file_path').eq('id', f('doc_id')).eq('owner_kind', me.kind).eq('owner_id', me.row.id).maybeSingle();
    if (doc) {
      await db.from('member_documents').delete().eq('id', doc.id);
      await db.storage.from('media').remove([doc.file_path]);
    }
    return Response.json(await view(db, me));
  }
  if (me.kind === 'employer' && action === 'offer_create') return offerCreate(db, me, f);
  if (me.kind === 'employer' && ['offer_close', 'offer_extend', 'offer_reopen'].includes(action)) {
    const in60 = new Date(Date.now() + 60 * 864e5).toISOString();
    const patch = action === 'offer_close' ? { closed_at: new Date().toISOString() }
      : action === 'offer_extend' ? { expires_at: in60 } : { closed_at: null, expires_at: in60 };
    const { error } = await db.from('job_offers').update(patch).eq('id', f('offer_id')).eq('employer_id', me.row.id);
    if (error) return fail('Action impossible. Réessayez.', 500, error.message);
    return Response.json(await view(db, me));
  }
  if (me.kind === 'employer' && action === 'offer_delete') {
    await db.from('job_offers').delete().eq('id', f('offer_id')).eq('employer_id', me.row.id);
    return Response.json(await view(db, me));
  }

  const wa = f('whatsapp') ? phone(f('whatsapp')) : null;
  if (f('whatsapp') && !wa) return fail('Numéro WhatsApp invalide.');

  let update;
  if (me.kind === 'professional') {
    if (!txt(f('full_name'), 120) || !txt(f('job_title'), 120) || !txt(f('city'), 80) || !txt(f('region'), 80)) return fail('Veuillez remplir tous les champs obligatoires.');
    update = { full_name: txt(f('full_name'), 120), job_title: txt(f('job_title'), 120), level: level(f('level')), skills: list(f('skills')),
      city: txt(f('city'), 80), region: txt(f('region'), 80), experience_years: Math.min(60, Math.max(0, parseInt(f('experience_years')) || 0)),
      bio: txt(f('bio'), 1500), whatsapp: wa, available_for_tasks: f('available_for_tasks') === 'on' };
  } else if (me.kind === 'provider') {
    if (!txt(f('company_name'), 160) || !txt(f('contact_name'), 120) || !txt(f('city'), 80) || !txt(f('region'), 80)) return fail('Veuillez remplir tous les champs obligatoires.');
    update = { company_name: txt(f('company_name'), 160), services: list(f('services')), city: txt(f('city'), 80), region: txt(f('region'), 80),
      description: txt(f('description'), 2000), contact_name: txt(f('contact_name'), 120), whatsapp: wa, available_for_tasks: f('available_for_tasks') === 'on' };
  } else {
    if (!txt(f('name'), 160) || !txt(f('region'), 80)) return fail('Veuillez remplir le nom et la région.');
    update = { name: txt(f('name'), 160), city: txt(f('city'), 80) || null, region: txt(f('region'), 80), whatsapp: wa };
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
