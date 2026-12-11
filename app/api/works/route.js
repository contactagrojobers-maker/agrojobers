import { publicDb, serverDb } from '../../../lib/db.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// Réalisations validées d'un profil (jamais les diplômes), avec des liens d'images temporaires.
export async function GET(request) {
  try {
    const sp = new URL(request.url).searchParams;
    const kind = sp.get('kind'), id = sp.get('id') ?? '';
    if (!['professional', 'provider'].includes(kind) || !/^[0-9a-f-]{36}$/i.test(id)) return Response.json({ ok: true, works: [] });
    const { data } = await publicDb().from('public_works').select('id, title, file_path').eq('owner_kind', kind).eq('owner_id', id).order('created_at', { ascending: false }).limit(8);
    const rows = data ?? [];
    if (!rows.length) return Response.json({ ok: true, works: [] });
    const { data: urls } = await serverDb().storage.from('media').createSignedUrls(rows.map(r => r.file_path), 3600);
    const byPath = Object.fromEntries((urls ?? []).map(u => [u.path, u.signedUrl]));
    return Response.json({ ok: true, works: rows.map(r => ({ id: r.id, title: r.title, url: byPath[r.file_path] })).filter(w => w.url) });
  } catch {
    return Response.json({ ok: true, works: [] });
  }
}
