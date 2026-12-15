import { serverDb } from '../../../lib/db.js';
import { txt, phone } from '../../../lib/validate.js';
import { turnstileOk } from '../../../lib/turnstile.js';

export const runtime = 'nodejs';
const fail = (message, status = 400, detail) => Response.json({ ok: false, message, detail }, { status });
const REGIONS = ['Adamaoua', 'Centre', 'Est', 'Extrême-Nord', 'Littoral', 'Nord', 'Nord-Ouest', 'Ouest', 'Sud', 'Sud-Ouest'];
const TITLES = ['titre_foncier', 'certificat_propriete', 'attestation_vente', 'autre'];
const okImage = f => f && typeof f === 'object' && f.size > 0 && ['image/webp', 'image/jpeg'].includes(f.type) && f.size <= 1048576;

async function handle(request) {
  let form;
  try { form = await request.formData(); } catch { return fail('Requête invalide.'); }
  if (form.get('website')) return Response.json({ ok: true });
  const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? '';
  if (!(await turnstileOk(form.get('cf-turnstile-response'), ip))) return fail('Vérification anti-robot échouée. Réessayez.');

  const f = k => form.get(k);
  const tel = phone(f('phone'));
  if (!tel) return fail('Numéro invalide. Format attendu : +237 6XX XXX XXX.');
  const kind = f('kind') === 'habitation' ? 'habitation' : f('kind') === 'agricole' ? 'agricole' : null;
  const role = f('seller_role') === 'demarcheur' ? 'demarcheur' : f('seller_role') === 'proprietaire' ? 'proprietaire' : null;
  const region = txt(f('region'), 80);
  if (!kind || !role || !REGIONS.includes(region) || txt(f('title'), 160).length < 3 || txt(f('seller_name'), 120).length < 2) return fail('Veuillez remplir tous les champs obligatoires.');
  if (f('attest') !== 'on') return fail('Vous devez certifier l’exactitude des informations et des pièces.');
  const surfaceValue = Number(String(f('surface') ?? '').replace(',', '.'));
  const m2 = f('surface_unit') === 'ha' ? surfaceValue * 10000 : surfaceValue;
  if (!(m2 > 0)) return fail('Indiquez la superficie du terrain.');
  const price = Math.round(Number(String(f('price') ?? '').replace(/\D/g, '')));

  const photos = form.getAll('photos').filter(x => x && typeof x === 'object' && x.size > 0);
  const proofs = form.getAll('proofs').filter(x => x && typeof x === 'object' && x.size > 0);
  if (!proofs.length) return fail('Joignez au moins une pièce justificative (titre foncier, certificat de propriété…).');
  if (role === 'demarcheur' && proofs.length < 2) return fail('Démarcheur : joignez le mandat du propriétaire et la pièce d’identité en plus du titre.');
  if (photos.length > 4 || proofs.length > 5) return fail('Trop d’images : 4 photos et 5 pièces au maximum.');
  if (![...photos, ...proofs].every(okImage)) return fail('Image refusée (WebP ou JPEG, 1 Mo maximum chacune).');

  const db = serverDb();
  const { data: listing, error } = await db.from('land_listings').insert({
    kind, title: txt(f('title'), 160), description: txt(f('description'), 3000) || null, surface_m2: m2, price_xaf: price > 0 ? price : null,
    negotiable: f('negotiable') === 'on', city: txt(f('city'), 80) || null, region, locality: txt(f('locality'), 120) || null,
    seller_role: role, seller_name: txt(f('seller_name'), 120), seller_phone: tel, title_type: TITLES.includes(f('title_type')) ? f('title_type') : null,
  }).select('id').single();
  if (error) return fail('Enregistrement impossible. Réessayez dans un instant.', 500, error.message);

  const uploaded = [];
  const put = async (file, fileKind) => {
    const path = `land/${listing.id}/${crypto.randomUUID()}.${file.type === 'image/webp' ? 'webp' : 'jpg'}`;
    const up = await db.storage.from('media').upload(path, file, { contentType: file.type });
    if (up.error) throw new Error(up.error.message);
    uploaded.push(path);
    const { error: e } = await db.from('land_files').insert({ listing_id: listing.id, kind: fileKind, file_path: path });
    if (e) throw new Error(e.message);
  };
  try {
    for (const p of photos) await put(p, 'photo');
    for (const p of proofs) await put(p, 'proof');
  } catch (e) {
    if (uploaded.length) await db.storage.from('media').remove(uploaded);
    await db.from('land_listings').delete().eq('id', listing.id);
    return fail('Envoi des images impossible. Réessayez.', 500, String(e.message));
  }
  return Response.json({ ok: true });
}

export async function POST(request) {
  try { return await handle(request); } catch (e) {
    console.error('land failed', e);
    return fail('Erreur du serveur. Réessayez dans un instant.', 500);
  }
}
