import Espace from './Espace.js';

export const metadata = { title: 'Mon espace | Agrojobers' };
export default function Page() {
  return (
    <>
      <section className="page-hero small"><div><p className="eyebrow">MON ESPACE</p><h1>Mon profil</h1></div></section>
      <main className="wrap"><Espace /></main>
    </>
  );
}
