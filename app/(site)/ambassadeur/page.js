import { PageHead } from '../../../components/Cards.js';
import { publicDb, serverDb } from '../../../lib/db.js';
import { getSettings, TIER_NAMES } from '../../../lib/referral.js';
import { money } from '../../../lib/format.js';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Devenir ambassadeur | Agrojobers', description: 'Recommandez Agrojobers autour de vous et soyez récompensé pour chaque profil validé.' };

const short = n => { const p = String(n ?? '').trim().split(/\s+/); return p.length > 1 ? `${p[0]} ${p[1][0].toUpperCase()}.` : p[0]; };

async function topAmbassadors() {
  try {
    const db = publicDb();
    const { data } = await db.from('public_ambassadors').select('owner_kind, owner_id, validated_count, level').gt('level', 0).order('validated_count', { ascending: false }).limit(10);
    const rows = data ?? [];
    const ids = k => rows.filter(r => r.owner_kind === k).map(r => r.owner_id);
    const [pros, provs] = await Promise.all([
      ids('professional').length ? db.from('public_professionals').select('id, full_name').in('id', ids('professional')) : { data: [] },
      ids('provider').length ? db.from('public_providers').select('id, company_name').in('id', ids('provider')) : { data: [] },
    ]);
    const names = Object.fromEntries([...(pros.data ?? []).map(p => [p.id, short(p.full_name)]), ...(provs.data ?? []).map(p => [p.id, p.company_name])]);
    return rows.filter(r => names[r.owner_id]).map(r => ({ name: names[r.owner_id], count: r.validated_count, level: r.level }));
  } catch { return []; }
}

export default async function Page() {
  const s = await getSettings(serverDb());
  const top = await topAmbassadors();
  return (
    <>
      <PageHead image="/images/a-propos.webp" eyebrow="AMBASSADEURS" title="Recommandez Agrojobers et soyez récompensé." text="Chaque membre inscrit reçoit un code personnel. Plus vous faites inscrire de professionnels et d’entreprises, plus vous gagnez et plus votre profil est mis en avant." />
      <main className="wrap about">
        <section className="about-block">
          <h2>Comment ça marche</h2>
          <ol className="about-steps">
            <li><b>Inscrivez-vous</b> sur Agrojobers : votre code personnel (par exemple AGRO-K7M2) apparaît dès la fin de l’inscription, puis dans « Mon espace ».</li>
            <li><b>Partagez-le</b> sur WhatsApp, dans vos groupes, à vos collègues, à vos élèves, à vos voisins. Le lien préremplit le code.</li>
            <li><b>Vos filleuls s’inscrivent</b> avec votre code. Leur profil est vérifié par l’équipe Agrojobers.</li>
            <li><b>Vous gagnez</b> {money(String(s.bonusSignup))} pour chaque profil validé, puis {money(String(s.bonusActive))} de plus quand votre filleul obtient sa première mise en relation avec un employeur. L’équipe vous verse vos gains par Mobile Money.</li>
          </ol>
        </section>
        <section className="about-block">
          <h2>Les niveaux d’ambassadeur</h2>
          <div className="about-grid">
            <div><h3>{TIER_NAMES[1]} · {s.tiers[0]} filleuls</h3><p>Le badge « Ambassadeur » s’affiche sur votre profil.</p></div>
            <div><h3>{TIER_NAMES[2]} · {s.tiers[1]} filleuls</h3><p>Votre profil passe devant les autres dans les listes.</p></div>
            <div><h3>{TIER_NAMES[3]} · {s.tiers[2]} filleuls</h3><p>Priorité maximale dans les listes et mise en avant sur Agrojobers.</p></div>
          </div>
          <p className="muted">Les filleuls comptent seulement quand leur profil est validé. Les profils faux ou en double ne sont pas comptés. Il n’y a aucun paiement à faire pour devenir ambassadeur.</p>
        </section>
        {top.length > 0 && (
          <section className="about-block">
            <h2>Les meilleurs ambassadeurs</h2>
            <ol className="top-amb">{top.map((a, i) => <li key={i}><b>{a.name}</b><span>{TIER_NAMES[a.level]} · {a.count} filleuls</span></li>)}</ol>
          </section>
        )}
        <p><a className="btn" href="/rejoindre">S’inscrire et recevoir mon code</a> <a className="btn outline" href="/connexion">J’ai déjà un compte : voir mon code</a></p>
      </main>
    </>
  );
}
