import { createClient } from '@supabase/supabase-js';

// Client navigateur des membres. Clé de stockage distincte de celle de l'admin :
// se connecter comme membre n'écrase pas la session administrateur.
let client;
export const memberDb = () => (client ??= createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  { auth: { storageKey: 'agrojobers-member' } },
));
