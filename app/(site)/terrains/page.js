import { listLand, REGIONS } from '../../../lib/catalogue.js';
import { LandCard, PageHead, Empty } from '../../../components/Cards.js';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Terrains à vendre | Agrojobers', description: 'Terrains agricoles et terrains d’habitation à vendre au Cameroun, dont les pièces sont examinées par l’équipe Agrojobers.' };

export default async function Page({ searchParams: sp }) {
  const items = await listLand(sp);
  const filtered = Boolean(sp.q || sp.city || sp.region || sp.type || sp.max);
  return (
    <>
      <PageHead image="/images/banniere-terrains.webp" eyebrow="TERRAINS" title="Terrains agricoles et terrains d’habitation à vendre."
        text="Chaque annonce est publiée après examen des pièces du vendeur par l’équipe Agrojobers." />
      <main className="wrap">
        <div className="sell-cta"><div><b>Vous avez un terrain à vendre ?</b><span>Propriétaire ou démarcheur, publiez votre annonce devant toute l’audience d’Agrojobers.</span></div><a className="btn" href="/terrains/vendre">Publier mon terrain →</a></div>
        <form className="filterbar" action="/terrains" method="get">
          <input name="q" defaultValue={sp.q ?? ''} placeholder="Mot-clé ou quartier" />
          <input name="city" defaultValue={sp.city ?? ''} placeholder="Ville" />
          <select name="type" defaultValue={sp.type ?? ''}>
            <option value="">Tous les terrains</option><option value="agricole">Terrains agricoles</option><option value="habitation">Terrains d’habitation</option>
          </select>
          <select name="region" defaultValue={sp.region ?? ''}>
            <option value="">Toutes les régions</option>{REGIONS.map(r => <option key={r}>{r}</option>)}
          </select>
          <input name="max" defaultValue={sp.max ?? ''} inputMode="numeric" placeholder="Prix maximum (FCFA)" />
          <button className="btn">Rechercher →</button>
        </form>
        <div className="cards">{items.map(i => <LandCard key={i.id} l={i} />)}</div>
        {!items.length && <Empty filtered={filtered} />}
        <div className="proof-box" style={{ marginTop: 28 }}>
          <b>Important : Agrojobers n’est pas le vendeur.</b>
          <p className="muted" style={{ margin: '6px 0 0' }}>Agrojobers met seulement en relation des acheteurs et des vendeurs. Nous n’achetons, ne vendons ni ne gérons aucun terrain, nous ne garantissons pas la validité des titres et nous ne recevons aucun argent du prix de vente. Visitez le terrain, rencontrez le propriétaire, faites contrôler le titre foncier auprès des services des Domaines et passez par un notaire avant de payer. <a href="/conditions#terrains">Lire les conditions</a>.</p>
        </div>
        <p className="muted" style={{ marginTop: 16 }}>Vous avez un terrain à vendre ? <a href="/terrains/vendre">Publiez votre annonce</a>. Propriétaires et démarcheurs doivent fournir leurs pièces justificatives.</p>
      </main>
    </>
  );
}
