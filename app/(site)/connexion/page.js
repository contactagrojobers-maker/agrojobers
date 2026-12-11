import LoginForm from './LoginForm.js';

export const metadata = { title: 'Connexion | Agrojobers' };
export default function Page() {
  return (
    <>
      <section className="page-hero small"><div><p className="eyebrow">MON ESPACE</p><h1>Connexion</h1><p>Utilisez le numéro de téléphone et le mot de passe choisis à votre inscription.</p></div></section>
      <main className="wrap"><LoginForm /></main>
    </>
  );
}
