import { PageHead } from '../../../components/Cards.js';
import { wa } from '../../../lib/catalogue.js';

export const metadata = { title: 'À propos | Agrojobers', description: 'Agrojobers met en relation les professionnels, les entreprises prestataires et les employeurs du secteur agricole au Cameroun.' };

const Block = ({ title, children }) => <section className="about-block"><h2>{title}</h2>{children}</section>;

export default function Page() {
  return (
    <>
      <PageHead image="/images/a-propos.webp" eyebrow="À PROPOS" title="Faire grandir l’emploi agricole, un talent à la fois." />
      <main className="wrap about">
        <Block title="Notre mission">
          <p>Agrojobers est la plateforme qui rapproche, au Cameroun, ceux qui travaillent la terre et l’élevage de ceux qui ont besoin de leurs compétences. Trouver un bon technicien, un ouvrier qualifié ou une entreprise de services agricoles est souvent long et incertain ; trouver un employeur sérieux l’est tout autant. Nous simplifions cette rencontre.</p>
        </Block>

        <Block title="Ce que nous proposons">
          <div className="about-grid">
            <div><h3>Aux professionnels</h3><p>Ouvriers, techniciens et ingénieurs créent leur profil en quelques minutes, avec leur métier, leur expérience et leur photo, puis restent visibles des employeurs.</p></div>
            <div><h3>Aux entreprises prestataires</h3><p>Une vitrine pour présenter leurs services agricoles et être trouvées par ceux qui en ont besoin.</p></div>
            <div><h3>Aux employeurs</h3><p>Un espace pour publier plusieurs offres, retirer celles qui sont pourvues, et accéder à des profils relus par notre équipe.</p></div>
          </div>
        </Block>

        <Block title="Comment ça marche">
          <ol className="about-steps">
            <li><b>Inscription rapide</b> : un formulaire, votre numéro de téléphone et un mot de passe. Aucun e-mail n’est nécessaire.</li>
            <li><b>Vérification</b> : l’équipe Agrojobers relit chaque profil et chaque offre avant publication.</li>
            <li><b>Mise en relation</b> : l’employeur demande à contacter un profil, et l’équipe organise l’échange.</li>
            <li><b>Avis</b> : après une collaboration, chacun peut laisser une note et un commentaire, relus avant publication.</li>
          </ol>
        </Block>

        <Block title="Notre vision">
          <p>Un secteur agricole camerounais où les compétences sont reconnues, où les employeurs sérieux trouvent vite les bonnes personnes, et où chaque professionnel peut bâtir sa réputation. Nous voulons faire d’Agrojobers la référence de confiance de l’emploi agricole.</p>
        </Block>

        <Block title="Nos engagements">
          <ul className="about-list">
            <li>Chaque profil et chaque offre est relu avant d’apparaître sur le site.</li>
            <li>Les numéros de téléphone ne sont jamais affichés publiquement.</li>
            <li>Les avis sont modérés, avec un numéro de téléphone obligatoire pour limiter les faux avis.</li>
            <li>Une équipe joignable sur WhatsApp pour vous accompagner.</li>
          </ul>
        </Block>

        <div className="about-cta">
          <a className="btn" href="/rejoindre">Rejoindre Agrojobers</a>
          <a className="btn outline" target="_blank" rel="noopener" href={wa('Bonjour Agrojobers, j’aimerais en savoir plus sur la plateforme.')}>Nous écrire sur WhatsApp</a>
        </div>
      </main>
    </>
  );
}
