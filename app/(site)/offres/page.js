import { listOffers } from '../../../lib/catalogue.js';
import { OfferCard, Filter, PageHead, Empty, isFiltered } from '../../../components/Cards.js';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Offres d’emploi | Agrojobers' };

export default async function Page({ searchParams }) {
  const items = await listOffers(searchParams);
  return (
    <>
      <PageHead image="/images/banniere-offres.webp" eyebrow="OFFRES D’EMPLOI" title="Les offres d’emploi agricole validées et disponibles" />
      <main className="wrap">
        <Filter action="/offres" sp={searchParams} placeholder="Poste ou mot-clé" levelLabel="Niveau recherché" />
        <div className="cards">{items.map(i => <OfferCard key={i.id} o={i} />)}</div>
        {!items.length && <Empty filtered={isFiltered(searchParams)} />}
      </main>
    </>
  );
}
