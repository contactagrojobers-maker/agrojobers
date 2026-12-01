export default function handler(request, response) {
  const rawUrl = process.env.SUPABASE_URL?.trim();
  const key = process.env.SUPABASE_ANON_KEY?.trim();
  let url;
  try {
    const parsed = new URL(rawUrl);
    url = parsed.hostname.endsWith('.supabase.co') ? parsed.origin : null;
  } catch { url = null; }
  response.setHeader('Content-Type', 'application/javascript; charset=utf-8');
  response.setHeader('Cache-Control', 'no-store');
  if (!url || !key) return response.status(503).send('window.AGROJOBERS_SUPABASE_CONFIG = null;');
  return response.status(200).send(`window.AGROJOBERS_SUPABASE_CONFIG = ${JSON.stringify({ url, key })};`);
}
