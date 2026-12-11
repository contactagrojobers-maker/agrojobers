import { listProviders } from '../../../lib/catalogue.js';
import { ProviderCard, Filter, PageHead, Empty, isFiltered } from '../../../components/Cards.js';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Prestataires | Agrojobers' };

export default async function Page({ searchParams }) {
  const items = await listProviders(searchParams);
  return (
    <>
      <PageHead image="/images/banniere-prestataires.webp" eyebrow="ENTREPRISES PRESTATAIRES" title="Des entreprises pour vos besoins agricoles." />
      <main className="wrap">
        <Filter tasksOption action="/prestataires" sp={searchParams} placeholder="Entreprise ou service" levels={false} />
        <div className="cards">{items.map(i => <ProviderCard key={i.id} p={i} />)}</div>
        {!items.length && <Empty filtered={isFiltered(searchParams)} />}
      </main>
    </>
  );
}
