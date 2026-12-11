import { listPros } from '../../../lib/catalogue.js';
import { ProCard, Filter, PageHead, Empty } from '../../../components/Cards.js';

export const metadata = { title: 'Professionnels | Agrojobers' };

export default async function Page({ searchParams }) {
  const items = await listPros(searchParams);
  return (
    <>
      <PageHead image="/images/banniere-professionnels.webp" eyebrow="PROFESSIONNELS" title="Trouvez le bon professionnel agricole." />
      <main className="wrap">
        <Filter action="/professionnels" sp={searchParams} placeholder="Métier ou ville" />
        <div className="cards">{items.map(i => <ProCard key={i.id} p={i} />)}</div>
        {!items.length && <Empty filtered={Boolean(searchParams.q || searchParams.region)} />}
      </main>
    </>
  );
}
