import { phone } from './validate.js';

export const SITE = process.env.NEXT_PUBLIC_SITE_URL || 'https://agrojobers.vercel.app';
export const TIER_NAMES = ['', 'Ambassadeur', 'Ambassadeur Argent', 'Ambassadeur Or'];
const MEMBER_TABLES = [['professional', 'professionals'], ['provider', 'providers'], ['employer', 'employers']];

export const refLink = code => `${SITE}/rejoindre?ref=${code}`;
export const shareText = code => `Rejoins AgroJobers, la plateforme de l’emploi agricole au Cameroun. Inscris-toi avec mon code ${code} : ${refLink(code)}`;

// Réglages modifiables depuis l'admin (montants, paliers, frais), avec des valeurs par défaut.
export async function getSettings(db) {
  const { data } = await db.from('app_settings').select('key, value');
  const m = Object.fromEntries((data ?? []).map(r => [r.key, Number(r.value)]));
  const n = (k, d) => (Number.isFinite(m[k]) ? m[k] : d);
  return { bonusSignup: n('referral_bonus_signup', 300), bonusActive: n('referral_bonus_active', 3000),
    tiers: [n('tier1', 3), n('tier2', 10), n('tier3', 25)], landFee: n('land_fee_xaf', 25000) };
}

export const tierOf = (validated, tiers) => (validated >= tiers[2] ? 3 : validated >= tiers[1] ? 2 : validated >= tiers[0] ? 1 : 0);

// Retrouve le parrain à partir de son code (AGRO-XXXX) ou de son numéro de téléphone.
export async function findReferrer(db, input) {
  const raw = String(input ?? '').trim();
  if (!raw) return null;
  const compact = raw.toUpperCase().replace(/\s+/g, '');
  const code = /^AGRO-?[A-Z0-9]{4}$/.test(compact) ? compact.replace(/^AGRO-?/, 'AGRO-') : null;
  const tel = code ? null : phone(raw);
  if (!code && !tel) return null;
  for (const [kind, table] of MEMBER_TABLES) {
    const { data } = await db.from(table).select('id, phone, whatsapp, referral_code').eq(code ? 'referral_code' : 'phone', code || tel).maybeSingle();
    if (data) return { kind, ...data };
  }
  return null;
}

// Résumé du parrainage d'un membre (affiché dans « Mon espace »).
export async function summary(db, kind, id, code) {
  const s = await getSettings(db);
  const { data } = await db.from('referral_detail').select('validated, active, signup_paid, active_paid').eq('referrer_kind', kind).eq('referrer_id', id);
  const rows = data ?? [];
  const validated = rows.filter(r => r.validated).length;
  const pending = rows.length - validated;
  const active = rows.filter(r => r.validated && r.active).length;
  const due = rows.filter(r => r.validated && !r.signup_paid).length * s.bonusSignup + rows.filter(r => r.validated && r.active && !r.active_paid).length * s.bonusActive;
  const level = tierOf(validated, s.tiers);
  const next = level < 3 ? { name: TIER_NAMES[level + 1], remaining: s.tiers[level] - validated } : null;
  return { code, link: refLink(code), share: shareText(code), validated, pending, active, due, level, tierName: TIER_NAMES[level], next, bonusSignup: s.bonusSignup, bonusActive: s.bonusActive, tiers: s.tiers };
}
