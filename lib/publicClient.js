import { createClient } from '@supabase/supabase-js';

// Client navigateur en lecture seule (clé anonyme) : uniquement les vues publiques.
let client;
export const publicClient = () => (client ??= createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  { auth: { persistSession: false } },
));
