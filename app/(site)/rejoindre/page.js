import Form from './Form.js';

export const metadata = { title: 'S’inscrire | Agrojobers' };
export default function Page() {
  return (
    <>
      <section className="page-hero small"><div><p className="eyebrow">REJOINDRE AGROJOBERS</p><h1>Inscrivez-vous en quelques minutes.</h1><p>Aucun compte ni e-mail nécessaire. Notre équipe vérifie votre dossier avant de le publier.</p></div></section>
      <main className="wrap"><Form /></main>
    </>
  );
}
