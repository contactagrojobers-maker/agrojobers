import { listTasks } from '../../../lib/catalogue.js';
import { OfferCard, Filter, PageHead, Empty, isFiltered } from '../../../components/Cards.js';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Tâches ponctuelles | Agrojobers' };

export default async function Page({ searchParams }) {
  const items = await listTasks(searchParams);
  return (
    <>
      <PageHead image="/images/banniere-offres.webp" eyebrow="TÂCHES PONCTUELLES" title="Défrichage, sarclage, nettoyage : des tâches à la demande."
        text="Des employeurs publient des travaux de courte durée. Proposez vos services, ou publiez votre propre tâche." />
      <main className="wrap">
        <Filter action="/taches" sp={searchParams} placeholder="Tâche ou mot-clé" levels={false} />
        <div className="cards">{items.map(i => <OfferCard key={i.id} o={i} />)}</div>
        {!items.length && <Empty filtered={isFiltered(searchParams)} />}
        <p className="muted" style={{ marginTop: 28 }}>Vous avez un travail ponctuel à confier ? <a href="/rejoindre">Publiez votre tâche</a>. Vous voulez être contacté pour ce genre de travaux ? <a href="/rejoindre">Inscrivez-vous</a> et cochez « Disponible pour tâches ponctuelles ».</p>
      </main>
    </>
  );
}
