import { listLand, REGIONS } from '../../../lib/catalogue.js';
import { LandCard, PageHead, Empty } from '../../../components/Cards.js';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Terrains à vendre | Agrojobers', description: 'Terrains agricoles et terrains d’habitation à vendre au Cameroun, avec pièces vérifiées par l’équipe Agrojobers.' };

export default async function Page({ searchParams: sp }) {
  const items = await listLand(sp);
  const filtered = Boolean(sp.q || sp.city || sp.region || sp.type || sp.max);
  return (
    <>
      <PageHead image="/images/banniere-offres.webp" eyebrow="TERRAINS" title="Terrains agricoles et terrains d’habitation à vendre."
        text="Chaque annonce est publiée après vérification des pièces du vendeur par l’équipe Agrojobers." />
      <main className="wrap">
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
        <p className="muted" style={{ marginTop: 28 }}>Vous avez un terrain à vendre ? <a href="/terrains/vendre">Publiez votre annonce</a>. Propriétaires et démarcheurs doivent fournir leurs pièces justificatives. Agrojobers n’est pas partie à la vente : visitez toujours le terrain et faites contrôler le titre avant de payer.</p>
      </main>
    </>
  );
}
