import { serverDb } from '../../../../lib/db.js';
import { randomInt } from 'node:crypto';

export const runtime = 'nodejs';
const TABLES = ['professionals', 'providers', 'employers'];
const NAME = { professionals: 'full_name', providers: 'company_name', employers: 'name' };
const ALPHABET = 'abcdefghjkmnpqrstuvwxyz23456789'; // sans caractères ambigus (0/o, 1/l/i)
const fail = (message, status = 400) => Response.json({ ok: false, message }, { status });

export async function POST(request) {
  try {
    const db = serverDb();
    const token = (request.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
    if (!token) return fail('Non autorisé.', 401);
    const { data: auth } = await db.auth.getUser(token);
    if (!auth?.user) return fail('Non autorisé.', 401);
    const { data: admin } = await db.from('admins').select('user_id').eq('user_id', auth.user.id).maybeSingle();
    if (!admin) return fail('Non autorisé.', 403);

    const { table, id } = await request.json();
    if (!TABLES.includes(table)) return fail('Requête invalide.');
    const { data: row } = await db.from(table).select(`id, user_id, phone, whatsapp, ${NAME[table]}`).eq('id', id).maybeSingle();
    if (!row?.user_id) return fail('Ce profil n’a pas de compte de connexion (profil d’exemple ?).');

    const password = Array.from({ length: 8 }, () => ALPHABET[randomInt(ALPHABET.length)]).join('');
    const { error } = await db.auth.admin.updateUserById(row.user_id, { password });
    if (error) return fail('Réinitialisation impossible : ' + error.message, 500);
    return Response.json({ ok: true, password, login: row.phone, whatsapp: row.whatsapp || row.phone, name: row[NAME[table]] });
  } catch (e) {
    return fail('Erreur du serveur : ' + String(e?.message ?? ''), 500);
  }
}
