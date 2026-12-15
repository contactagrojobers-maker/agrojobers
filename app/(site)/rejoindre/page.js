import Form from './Form.js';
import { PageHead } from '../../../components/Cards.js';

export const metadata = { title: 'S’inscrire | Agrojobers' };
export default function Page() {
  return (
    <>
      <PageHead image="/images/banniere-inscription.webp" eyebrow="REJOINDRE AGROJOBERS" title="Inscrivez-vous en quelques minutes." text="Aucun compte ni e-mail nécessaire. Notre équipe vérifie votre dossier avant de le publier." />
      <main className="wrap"><Form /><p className="muted" style={{ textAlign: 'center', marginTop: 20 }}>Déjà inscrit ? Gagnez de l’argent en recommandant Agrojobers : <a href="/ambassadeur">devenez ambassadeur</a>.</p></main>
    </>
  );
}
