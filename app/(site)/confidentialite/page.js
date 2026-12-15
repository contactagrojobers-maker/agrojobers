import { PageHead } from '../../../components/Cards.js';

export const metadata = { title: 'Politique de confidentialité | Agrojobers', description: 'Quelles données Agrojobers collecte, pourquoi, qui les voit, combien de temps elles sont conservées et comment exercer vos droits.' };

const Block = ({ title, children }) => <section className="about-block"><h2>{title}</h2>{children}</section>;

export default function Page() {
  return (
    <>
      <PageHead image="/images/a-propos.webp" eyebrow="CONFIDENTIALITÉ" title="Vos données, expliquées simplement." text="Dernière mise à jour : décembre 2026." />
      <main className="wrap about legal">
        <Block title="Qui est responsable de vos données ?">
          <p>Agrojobers, plateforme de mise en relation agricole au Cameroun. Contact : contact.agrojobers@gmail.com ou WhatsApp +237 675 998 580.</p>
        </Block>

        <Block title="Quelles données collectons-nous ?">
          <ul className="about-list">
            <li><b>Profils (professionnels, prestataires, employeurs) :</b> nom, métier ou activité, compétences, ville et région, présentation, photo ou logo, numéro de téléphone et WhatsApp, mot de passe (conservé chiffré, nous ne pouvons pas le lire).</li>
            <li><b>Documents :</b> diplômes (privés, vus seulement par l’équipe) et photos de réalisations (publiées après validation).</li>
            <li><b>Annonces de terrains :</b> description, prix, localisation, photos (publiques) et pièces justificatives telles que titre foncier, pièce d’identité et mandat (<b>privées</b>, vues seulement par l’équipe).</li>
            <li><b>Demandes de contact et avis :</b> nom, numéro de téléphone, message, note et commentaire.</li>
            <li><b>Parrainage :</b> code de parrainage, lien entre parrain et filleul, montants dus et versés.</li>
            <li><b>Statistiques de visite :</b> pages consultées, de façon agrégée, pour améliorer le site.</li>
          </ul>
        </Block>

        <Block title="Pourquoi, et qui voit quoi ?">
          <ul className="about-list">
            <li><b>Publié sur le site :</b> nom ou nom d’entreprise, métier, compétences, ville et région, présentation, photo ou logo, réalisations validées, avis publiés, et pour les terrains les informations de l’annonce. <b>Votre numéro de téléphone n’est jamais affiché publiquement.</b></li>
            <li><b>Vu uniquement par l’équipe Agrojobers :</b> numéros de téléphone, diplômes, pièces des terrains, demandes de contact, informations de parrainage et de paiement.</li>
            <li><b>Mise en relation :</b> quand une personne demande à vous contacter, l’équipe vous transmet son nom et son numéro, ou lui transmet les vôtres, uniquement pour cet échange.</li>
            <li>Nous ne vendons pas vos données et nous ne les cédons pas à des annonceurs.</li>
          </ul>
        </Block>

        <Block title="Prestataires techniques">
          <p>Le site s’appuie sur des services d’hébergement et de base de données (Vercel, Supabase), sur un contrôle anti-robot (Cloudflare Turnstile) et sur WhatsApp pour les échanges avec l’équipe. Ces services traitent des données pour notre compte, avec leurs propres mesures de sécurité ; certaines peuvent être situées hors du Cameroun.</p>
        </Block>

        <Block title="Combien de temps ?">
          <p>Vos données sont conservées tant que votre compte ou votre annonce existe. Quand vous supprimez une annonce, ses photos et pièces sont supprimées. Quand vous demandez la suppression de votre compte, votre profil, vos documents et vos parrainages sont effacés, sauf les informations que nous devons garder pour nos obligations comptables ou pour prévenir la fraude, pendant la durée nécessaire.</p>
        </Block>

        <Block title="Vos droits">
          <p>Vous pouvez à tout moment consulter et corriger vos informations depuis « Mon espace », supprimer vos annonces, documents et offres, changer votre mot de passe, et nous demander la suppression de votre compte ou une copie de vos données en nous écrivant par WhatsApp ou par e-mail. Nous répondons dans un délai raisonnable.</p>
        </Block>

        <Block title="Sécurité">
          <p>Les pièces justificatives et les diplômes sont stockés dans un espace privé, accessibles seulement à l’équipe par des liens temporaires. Les accès administrateur sont protégés. Aucun système n’est infaillible : choisissez un mot de passe que vous n’utilisez pas ailleurs et ne le communiquez à personne, pas même à quelqu’un se présentant comme Agrojobers.</p>
        </Block>

        <Block title="Modifications">
          <p>Nous pouvons mettre à jour cette politique ; la date de mise à jour figure en haut de page. Voir aussi nos <a href="/conditions">conditions d’utilisation</a>.</p>
        </Block>
      </main>
    </>
  );
}
