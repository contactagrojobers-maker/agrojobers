'use client';
import { useState } from 'react';

export default function SiteNav() {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  return (
    <header className={`nav ${open ? 'open' : ''}`}>
      <a className="logo" href="/" aria-label="Agrojobers" />
      <nav className="links" onClick={close}>
        <a href="/professionnels">Trouver un professionnel</a>
        <a href="/prestataires">Trouver une entreprise</a>
        <a href="/offres">Offres d’emploi</a>
        <a href="/taches">Tâches ponctuelles</a>
        <a href="/terrains">Terrains</a>
        <a href="/a-propos">À propos</a>
      </nav>
      <div className="actions" onClick={close}>
        <a href="/connexion">Mon espace</a>
        <a className="btn" href="/rejoindre">S’inscrire / publier une offre</a>
      </div>
      <button className="menu" aria-label="Menu" onClick={() => setOpen(!open)}>☰</button>
    </header>
  );
}
