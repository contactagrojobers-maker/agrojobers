import SiteNav from '../../components/SiteNav.js';
import Tracker from '../../components/Tracker.js';

const WA = process.env.NEXT_PUBLIC_ADMIN_WHATSAPP || '237675998580';

export default function SiteLayout({ children }) {
  return (
    <>
      <div className="top"><span>🇨🇲 La plateforme de l’emploi agricole au Cameroun</span><a href={`tel:+${WA}`}>+237 675 998 580</a></div>
      <Tracker />
      <SiteNav />
      {children}
      <footer className="site-footer">
        <div><a className="logo logo-light" href="/" aria-label="Agrojobers" /><p>Faire grandir l’emploi agricole,<br />un talent à la fois.</p></div>
        <div><b>RECRUTER</b><a href="/professionnels">Professionnels</a><a href="/prestataires">Prestataires</a><a href="/offres">Offres d’emploi</a><a href="/taches">Tâches ponctuelles</a><a href="/terrains">Terrains à vendre</a></div>
        <div><b>S’INSCRIRE</b><a href="/rejoindre">Professionnel</a><a href="/rejoindre">Entreprise prestataire</a><a href="/rejoindre">Employeur</a></div>
        <div><b>AGROJOBERS</b><a href="/a-propos">À propos</a><a href="/ambassadeur">Devenir ambassadeur</a><a href="/terrains/vendre">Vendre un terrain</a><a href="/connexion">Mon espace</a><a href="/conditions">Conditions d’utilisation</a><a href="/confidentialite">Confidentialité</a></div>
        <div><b>CONTACT</b><a href={`tel:+${WA}`}>+237 675 998 580</a><a href="mailto:contact.agrojobers@gmail.com">contact.agrojobers@gmail.com</a></div>
      </footer>
      <div className="global-support"><a target="_blank" rel="noopener" aria-label="WhatsApp" href={`https://wa.me/${WA}?text=${encodeURIComponent('Bonjour Agrojobers, j’ai besoin d’aide.')}`}>◔</a></div>
    </>
  );
}
