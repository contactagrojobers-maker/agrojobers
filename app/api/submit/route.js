import { serverDb } from '../../../lib/db.js';
import { findReferrer } from '../../../lib/referral.js';

export const runtime = 'nodejs';

const LEVELS = ['ouvrier', 'technicien', 'ingenieur', 'autre'];
const CONTRACTS = ['CDI', 'CDD', 'Saisonnier', 'Stage', 'Prestation'];
const isoDate = v => (/^\d{4}-\d{2}-\d{2}$/.test(String(v ?? '')) ? String(v) : null);
const txt = (v, max) => String(v ?? '').trim().slice(0, max);
const list = v => txt(v, 300).split(',').map(s => s.trim()).filter(Boolean).slice(0, 12);
const level = v => (LEVELS.includes(v) ? v : 'autre');
const phone = v => {
  const n = String(v ?? '').replace(/[\s.-]/g, '').replace(/^\+?237/, '');
  return /^[26]\d{8}$/.test(n) ? `+237 ${n.slice(0, 3)} ${n.slice(3, 6)} ${n.slice(6)}` : null;
};
const fail = (message, status = 400, detail) => Response.json({ ok: false, message, detail }, { status });
// Adresse technique (jamais utilisée pour écrire à quelqu'un) : le domaine doit exister pour être accepté par Supabase Auth.
const AUTH_DOMAIN = 'agrojobers.vercel.app';

async function turnstileOk(token, ip) {
  if (!process.env.TURNSTILE_SECRET_KEY) return true;
  if (!token) return false;
  const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
    method: 'POST',
    body: new URLSearchParams({ secret: process.env.TURNSTILE_SECRET_KEY, response: token, remoteip: ip }),
  });
  return (await res.json()).success === true;
}

async function handle(request) {
  let form;
  try { form = await request.formData(); } catch { return fail('Requête invalide.'); }
  if (form.get('website')) return Response.json({ ok: true });

  const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? '';
  if (!(await turnstileOk(form.get('cf-turnstile-response'), ip))) return fail('Vérification anti-robot échouée. Réessayez.');

  const f = k => form.get(k);
  const kind = f('kind');
  const tel = phone(f('phone'));
  if (!tel) return fail('Numéro invalide. Format attendu : +237 6XX XXX XXX.');
  const wa = f('whatsapp') ? phone(f('whatsapp')) : null;
  if (f('whatsapp') && !wa) return fail('Numéro WhatsApp invalide.');

  const member = kind === 'professional' || kind === 'provider';
  const account = member || kind === 'offer'; // les employeurs ont aussi un compte
  const password = String(f('password') ?? '');
  if (account && (password.length < 8 || password.length > 72)) return fail('Le mot de passe doit contenir au moins 8 caractères.');

  // Parrainage (facultatif) : code AGRO-XXXX ou numéro du parrain, qui doit déjà être inscrit.
  let referrer = null;
  if (member && txt(f('referral'), 40)) {
    referrer = await findReferrer(serverDb(), f('referral'));
    if (!referrer) return fail('Code de parrainage introuvable. Vérifiez-le, ou laissez ce champ vide.');
    if (referrer.phone === tel || referrer.whatsapp === tel) return fail('Vous ne pouvez pas vous parrainer vous-même.');
  }

  const file = f('photo');
  const hasFile = file && typeof file === 'object' && file.size > 0;
  if (hasFile && (!['image/webp', 'image/jpeg'].includes(file.type) || file.size > 1048576)) return fail('Image refusée (WebP ou JPEG, 1 Mo maximum).');

  let table, row, mediaColumn = null;
  if (kind === 'professional') {
    if (!txt(f('full_name'), 120) || !txt(f('job_title'), 120) || !txt(f('city'), 80) || !txt(f('region'), 80)) return fail('Veuillez remplir tous les champs obligatoires.');
    table = 'professionals'; mediaColumn = 'photo_path';
    row = { full_name: txt(f('full_name'), 120), job_title: txt(f('job_title'), 120), level: level(f('level')), skills: list(f('skills')),
      city: txt(f('city'), 80), region: txt(f('region'), 80), experience_years: Math.min(60, Math.max(0, parseInt(f('experience_years')) || 0)),
      bio: txt(f('bio'), 1500), phone: tel, whatsapp: wa, available_for_tasks: f('available_for_tasks') === 'on' };
  } else if (kind === 'provider') {
    if (!txt(f('company_name'), 160) || !txt(f('contact_name'), 120) || !txt(f('city'), 80) || !txt(f('region'), 80)) return fail('Veuillez remplir tous les champs obligatoires.');
    table = 'providers'; mediaColumn = 'logo_path';
    row = { company_name: txt(f('company_name'), 160), services: list(f('services')), city: txt(f('city'), 80), region: txt(f('region'), 80),
      description: txt(f('description'), 2000), contact_name: txt(f('contact_name'), 120), phone: tel, whatsapp: wa, available_for_tasks: f('available_for_tasks') === 'on' };
  } else if (kind === 'offer') {
    if (!txt(f('title'), 160) || !txt(f('description'), 3000) || !txt(f('region'), 80) || !txt(f('employer_name'), 120)) return fail('Veuillez remplir tous les champs obligatoires.');
    table = 'job_offers';
    row = { title: txt(f('title'), 160), wanted_level: level(f('wanted_level')), description: txt(f('description'), 3000),
      city: txt(f('city'), 80) || null, region: txt(f('region'), 80), employer_name: txt(f('employer_name'), 120), employer_phone: tel,
      contract_type: CONTRACTS.includes(f('contract_type')) ? f('contract_type') : null, salary: txt(f('salary'), 80) || null, deadline: isoDate(f('deadline')),
      kind: f('offer_kind') === 'task' ? 'task' : 'job', task_type: f('offer_kind') === 'task' ? txt(f('task_type'), 60) || null : null };
  } else if (kind === 'contact') {
    if (!['professional', 'provider', 'land'].includes(f('target_kind')) || !txt(f('target_id'), 40) || !txt(f('requester_name'), 120)) return fail('Demande incomplète.');
    table = 'contact_requests';
    row = { target_kind: f('target_kind'), target_id: f('target_id'), requester_name: txt(f('requester_name'), 120), requester_phone: tel, message: txt(f('message'), 1000) };
  } else if (kind === 'review') {
    const tk = f('target_kind'), tid = txt(f('target_id'), 40);
    const source = { professional: 'professionals', provider: 'providers', employer: 'employers' }[tk];
    const rating = Number(f('rating'));
    if (!source || !tid || !txt(f('author_name'), 120)) return fail('Avis incomplet.');
    if (!(rating >= 1 && rating <= 5 && rating * 2 === Math.round(rating * 2))) return fail('Choisissez une note entre 1 et 5.');
    const comment = txt(f('comment'), 1000);
    if (comment.length < 20) return fail('Votre commentaire doit contenir au moins 20 caractères.');
    const mail = txt(f('author_email'), 120);
    if (mail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail)) return fail('Adresse e-mail invalide.');
    const { data: target } = await serverDb().from(source).select('phone, whatsapp').eq('id', tid).maybeSingle();
    if (!target) return fail('Profil introuvable.');
    if (target.phone === tel || target.whatsapp === tel) return fail('Vous ne pouvez pas noter votre propre profil.');
    table = 'reviews';
    row = { target_kind: tk, target_id: tid, rating, comment, author_name: txt(f('author_name'), 120), author_phone: tel, author_email: mail || null };
  } else return fail('Type de formulaire inconnu.');

  const db = serverDb();
  let userId = null, mediaPath = null, employerId = null, myCode = null;
  const undo = async () => {
    if (employerId) await db.from('employers').delete().eq('id', employerId);
    if (userId) await db.auth.admin.deleteUser(userId);
    if (mediaPath) await db.storage.from('media').remove([mediaPath]);
  };

  if (account) {
    // Compte de connexion : l'identifiant est le numéro de téléphone (aucun e-mail envoyé).
    const { data, error } = await db.auth.admin.createUser({
      email: `m${tel.replace(/\D/g, '')}@${AUTH_DOMAIN}`, password, email_confirm: true,
    });
    if (error) {
      const taken = /already|registered|exists/i.test(error.message);
      return fail(taken ? 'Ce numéro est déjà inscrit. Connectez-vous via « Mon espace » pour modifier votre profil ou publier une offre.' : 'Création du compte impossible. Réessayez.', taken ? 409 : 500, error.message);
    }
    userId = data.user.id;
    if (member) row.user_id = userId;
  }

  if (hasFile && mediaColumn) {
    mediaPath = `${kind}/${crypto.randomUUID()}.${file.type === 'image/webp' ? 'webp' : 'jpg'}`;
    const { error } = await db.storage.from('media').upload(mediaPath, file, { contentType: file.type });
    if (error) { mediaPath = null; await undo(); return fail('Envoi de l’image impossible. Réessayez.', 500); }
    row[mediaColumn] = mediaPath;
  }

  if (kind === 'offer') {
    const { data: emp, error: empError } = await db.from('employers')
      .insert({ user_id: userId, name: row.employer_name, phone: tel, city: row.city, region: row.region }).select('id, referral_code').single();
    if (empError) { await undo(); return fail('Enregistrement impossible. Réessayez dans un instant.', 500, empError.message); }
    employerId = emp.id; myCode = emp.referral_code ?? null;
    row.employer_id = emp.id;
  }

  const { data: created, error } = await db.from(table).insert(row).select(member ? 'id, referral_code' : 'id').single();
  if (error) {
    await undo();
    if (error.code === '23505' && kind === 'review') return fail('Vous avez déjà donné un avis sur ce profil avec ce numéro.', 409); return fail('Enregistrement impossible. Réessayez dans un instant.', 500, error.message); }
  if (member) {
    myCode = created?.referral_code ?? null;
    if (referrer && created?.id) {
      const { error: refError } = await db.from('referrals').insert({ referrer_kind: referrer.kind, referrer_id: referrer.id, referred_kind: kind, referred_id: created.id, code: referrer.referral_code });
      if (refError) console.error('referral insert failed', refError.message);
    }
  }
  return Response.json({ ok: true, login: account ? tel : null, code: myCode });
}

export async function POST(request) {
  try {
    return await handle(request);
  } catch (e) {
    console.error('submit failed', e);
    const config = /key|jwt|supabase|url|fetch/i.test(String(e?.message));
    return fail(config ? 'Configuration du serveur incomplète (clé Supabase manquante ou invalide). Prévenez l’administrateur.' : 'Erreur du serveur. Réessayez dans un instant.', 500);
  }
}
