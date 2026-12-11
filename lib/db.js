import { createClient } from '@supabase/supabase-js';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
// no-store : Next.js ne doit jamais garder en cache les données ni les liens d'images (ils expirent).
const opts = { auth: { persistSession: false }, global: { fetch: (u, o) => fetch(u, { ...o, cache: 'no-store' }) } };

// Clé serveur : uniquement dans les routes API et les pages serveur.
export const serverDb = () => createClient(url, process.env.SUPABASE_SERVICE_ROLE_KEY, opts);
export const publicDb = () => createClient(url, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY, opts);
