import VendreForm from './VendreForm.js';
import { PageHead } from '../../../../components/Cards.js';
import { serverDb } from '../../../../lib/db.js';
import { getSettings } from '../../../../lib/referral.js';
import { money } from '../../../../lib/format.js';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Vendre un terrain | Agrojobers' };

export default async function Page() {
  const s = await getSettings(serverDb());
  const fee = money(String(s.landFee));
  return (
    <>
      <PageHead image="/images/banniere-vendre-terrain.webp" eyebrow="TERRAINS" title="Publiez votre terrain devant toute l’audience d’Agrojobers."
        text={`Frais de publication : ${fee} pour 90 jours, à régler après la vérification de vos pièces.`} />
      <main className="wrap">
        <VendreForm fee={fee} />
      </main>
    </>
  );
}
