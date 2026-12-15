import { PageHead } from '../../../components/Cards.js';

export const metadata = { title: 'Conditions d’utilisation | Agrojobers', description: 'Règles d’utilisation d’Agrojobers : rôle d’intermédiaire, inscriptions, offres, mises en relation, terrains, parrainage et responsabilités.' };

const Block = ({ id, title, children }) => <section className="about-block" id={id}><h2>{title}</h2>{children}</section>;

export default function Page() {
  return (
    <>
      <PageHead image="/images/a-propos.webp" eyebrow="CONDITIONS" title="Conditions d’utilisation d’Agrojobers." text="Dernière mise à jour : décembre 2026." />
      <main className="wrap about legal">
        <Block title="1. Qui sommes-nous, et que faisons-nous ?">
          <p>Agrojobers est une plateforme en ligne de <b>mise en relation</b> dans le secteur agricole au Cameroun. Elle permet à des professionnels, des entreprises prestataires, des employeurs, des vendeurs et des acheteurs de terrains de se rencontrer. Pour toute question : contact.agrojobers@gmail.com ou WhatsApp +237 675 998 580.</p>
          <p><b>Agrojobers est un simple intermédiaire.</b> Nous ne sommes ni l’employeur, ni le recruteur, ni le prestataire, ni le vendeur, ni l’acheteur, ni l’agent immobilier ou le notaire des personnes qui utilisent la plateforme. Les contrats (travail, prestation, vente) sont conclus directement entre les personnes concernées, sous leur seule responsabilité.</p>
        </Block>

        <Block title="2. Inscription et compte">
          <ul className="about-list">
            <li>L’inscription se fait avec un numéro de téléphone et un mot de passe. Vous devez avoir 18 ans révolus et fournir des informations exactes.</li>
            <li>Vous êtes responsable de la confidentialité de votre mot de passe et de toute action faite depuis votre compte.</li>
            <li>Chaque profil, offre ou annonce est relu par l’équipe avant publication. Nous pouvons refuser, modifier, suspendre ou supprimer tout contenu inexact, trompeur, illégal ou contraire à ces conditions, sans que cela ouvre droit à une indemnité.</li>
            <li>Les mentions comme « Diplôme vérifié » signifient que l’équipe a examiné le document transmis ; elles ne remplacent pas les vérifications que chacun doit faire avant de s’engager.</li>
          </ul>
        </Block>

        <Block title="3. Mises en relation et paiement">
          <p>Les coordonnées ne sont pas affichées publiquement : la personne intéressée passe par l’équipe Agrojobers, qui organise l’échange. Certaines mises en relation, ainsi que la publication de certaines annonces, sont payantes ; le montant vous est communiqué <b>avant</b> tout paiement, par Mobile Money. Le paiement rémunère notre service de mise en relation. Il ne garantit ni un recrutement, ni une mission, ni une vente. Sauf erreur de notre part, il n’est pas remboursable une fois le service rendu.</p>
          <p>Agrojobers ne reçoit jamais l’argent d’une transaction entre deux utilisateurs (salaire, prix d’une prestation, prix d’un terrain). Ne payez ces sommes qu’à la personne concernée, et jamais à quelqu’un qui prétend agir pour Agrojobers sans que l’équipe vous l’ait confirmé sur notre numéro officiel.</p>
        </Block>

        <Block id="terrains" title="4. Annonces de terrains : rôle d’Agrojobers">
          <p>Les annonces de terrains (agricoles ou d’habitation) sont publiées par des vendeurs, propriétaires ou démarcheurs. À ce sujet :</p>
          <ul className="about-list">
            <li><b>Agrojobers met seulement en relation</b> des acheteurs et des vendeurs. Nous ne vendons, n’achetons, ne louons ni ne gérons aucun terrain, nous ne sommes pas partie à la vente et nous ne percevons aucune commission sur le prix.</li>
            <li>Nous demandons des pièces justificatives (titre foncier ou autre document de propriété, pièce d’identité, mandat pour les démarcheurs) et nous les <b>examinons</b>. Cet examen est un contrôle de cohérence ; il <b>ne garantit ni l’authenticité des documents, ni la validité du titre, ni l’absence de litige, d’hypothèque ou de double vente</b>.</li>
            <li>L’acheteur doit visiter le terrain, rencontrer le propriétaire, faire contrôler le titre foncier auprès des services compétents (Domaines, Cadastre) et passer par un notaire avant tout paiement. Il ne doit jamais verser d’acompte à un inconnu sans ces vérifications.</li>
            <li>Le vendeur certifie qu’il est propriétaire ou dûment mandaté, que les informations et les pièces sont exactes, et que le terrain n’est pas déjà vendu ou en litige. Il est seul responsable de ses déclarations. Une fausse déclaration entraîne le retrait de l’annonce et peut être signalée aux autorités.</li>
            <li>Les frais de publication rémunèrent la publication de l’annonce pendant la durée indiquée (90 jours, renouvelable). Ils ne sont pas remboursés en cas de suppression de l’annonce par le vendeur ou de vente conclue ailleurs.</li>
            <li>Les vendeurs peuvent modifier, marquer comme vendue ou supprimer leur annonce depuis leur espace. Les informations clés (superficie, région, pièces) ne peuvent être changées qu’avec l’accord de l’équipe.</li>
            <li>Agrojobers peut retirer à tout moment une annonce suspecte et transmettre aux autorités compétentes les informations utiles à une enquête.</li>
          </ul>
        </Block>

        <Block title="5. Offres d’emploi, tâches ponctuelles et prestations">
          <p>Les employeurs et les personnes qui proposent une tâche ponctuelle restent seuls responsables de la nature de l’offre, de la rémunération et du respect du droit du travail. Les professionnels et prestataires restent responsables de l’exactitude de leur profil (diplômes, expérience, services). Agrojobers n’est pas l’employeur des personnes mises en relation et n’est pas responsable de l’exécution des missions, des retards, des dommages ou des impayés entre utilisateurs.</p>
        </Block>

        <Block title="6. Avis">
          <p>Les avis doivent être honnêtes, fondés sur une expérience réelle, et ne contenir ni insulte, ni propos discriminatoire, ni information privée. L’auteur laisse un numéro de téléphone pour limiter les faux avis ; ce numéro n’est pas publié. Nous pouvons refuser ou retirer un avis.</p>
        </Block>

        <Block title="7. Parrainage (ambassadeurs)">
          <p>Seul un membre inscrit peut parrainer. Les primes ne sont dues que pour des profils réellement validés et ne sont versées qu’à la demande de l’ambassadeur, par l’équipe, par Mobile Money. Les montants et les paliers peuvent évoluer pour l’avenir ; les gains déjà acquis ne sont pas remis en cause. Toute fraude (faux profils, auto-parrainage, inscriptions artificielles) entraîne la perte des primes et la suspension du compte.</p>
        </Block>

        <Block title="8. Comportements interdits">
          <ul className="about-list">
            <li>Publier de fausses informations, de faux documents, usurper l’identité d’une personne ou d’une organisation.</li>
            <li>Proposer un bien dont on n’est pas propriétaire ou mandaté, ou un emploi fictif ou payant pour le candidat.</li>
            <li>Harceler, tromper ou escroquer d’autres utilisateurs ; collecter les données des membres pour d’autres usages.</li>
            <li>Perturber le fonctionnement du site.</li>
          </ul>
        </Block>

        <Block title="9. Responsabilité">
          <p>Nous faisons de notre mieux pour relire les contenus et maintenir le site disponible, mais nous ne pouvons pas garantir l’absence d’erreur, d’interruption ou de fraude de la part d’un utilisateur. Dans les limites permises par la loi, Agrojobers n’est pas responsable des pertes résultant d’un contrat ou d’une transaction conclu entre utilisateurs, ni de l’usage que ceux-ci font des informations publiées. Cette clause ne limite pas notre responsabilité en cas de faute lourde ou intentionnelle.</p>
        </Block>

        <Block title="10. Données personnelles">
          <p>Le traitement de vos données est expliqué dans notre <a href="/confidentialite">politique de confidentialité</a>.</p>
        </Block>

        <Block title="11. Modifications et droit applicable">
          <p>Nous pouvons modifier ces conditions ; la version en ligne fait foi et la date de mise à jour figure en haut de page. En continuant à utiliser le site, vous acceptez la version en vigueur. Ces conditions sont régies par le droit camerounais ; les tribunaux camerounais sont compétents, après tentative de règlement amiable en nous écrivant d’abord.</p>
        </Block>
      </main>
    </>
  );
}
