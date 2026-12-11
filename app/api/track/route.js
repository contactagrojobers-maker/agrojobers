import { serverDb } from '../../../lib/db.js';

export const runtime = 'nodejs';
const BOT = /bot|crawl|spider|slurp|preview|monitor|headless|lighthouse/i;

export async function POST(request) {
  try {
    if (BOT.test(request.headers.get('user-agent') || '')) return Response.json({ ok: true });
    const { path, vid } = await request.json();
    if (!/^[a-z0-9-]{8,64}$/i.test(String(vid ?? ''))) return Response.json({ ok: false }, { status: 400 });
    const p = String(path ?? '/').split('?')[0].slice(0, 120);
    if (!p.startsWith('/') || /^\/(admin|api|_next)/.test(p)) return Response.json({ ok: true });
    await serverDb().from('visits').insert({ visitor: vid, path: p }); // doublon (même jour, même page) ignoré
    return Response.json({ ok: true });
  } catch {
    return Response.json({ ok: false }, { status: 200 });
  }
}
