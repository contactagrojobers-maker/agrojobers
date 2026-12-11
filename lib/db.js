import { createClient } from '@supabase/supabase-js';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const opts = { auth: { persistSession: false } };

// Clé serveur : uniquement dans les routes API et les pages serveur.
export const serverDb = () => createClient(url, process.env.SUPABASE_SERVICE_ROLE_KEY, opts);
export const publicDb = () => createClient(url, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY, opts);
