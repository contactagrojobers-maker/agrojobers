'use client';
import { useState } from 'react';
import { usePathname } from 'next/navigation';

const LINKS = [
  ['/professionnels', 'Trouver un professionnel'], ['/prestataires', 'Trouver une entreprise'], ['/offres', 'Offres d’emploi'],
  ['/taches', 'Tâches ponctuelles'], ['/terrains', 'Terrains'], ['/a-propos', 'À propos'],
];

export default function SiteNav() {
  const [open, setOpen] = useState(false);
  const path = usePathname() || '/';
  const close = () => setOpen(false);
  const here = href => path === href || path.startsWith(href + '/');
  const cls = href => (here(href) ? 'on' : undefined);
  const cur = href => (here(href) ? 'page' : undefined);
  return (
    <header className={`nav ${open ? 'open' : ''}`}>
      <a className="logo" href="/" aria-label="Agrojobers" />
      <nav className="links" onClick={close}>
        {LINKS.map(([href, label]) => <a key={href} href={href} className={cls(href)} aria-current={cur(href)}>{label}</a>)}
      </nav>
      <div className="actions" onClick={close}>
        <a href="/connexion" className={cls('/connexion') || cls('/espace')} aria-current={cur('/connexion') || cur('/espace')}>Mon espace</a>
        <a className="btn" href="/rejoindre">S’inscrire / publier une offre</a>
      </div>
      <button className="menu" aria-label="Menu" onClick={() => setOpen(!open)}>☰</button>
    </header>
  );
}
