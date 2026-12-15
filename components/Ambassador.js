'use client';
import { useState } from 'react';

const SITE = 'https://agrojobers.vercel.app';

// Encadré « Devenez ambassadeur » : code personnel, lien et partage WhatsApp (écran de confirmation d'inscription).
export default function Ambassador({ code }) {
  const [copied, setCopied] = useState(false);
  const link = `${SITE}/rejoindre?ref=${code}`;
  const text = `Rejoins AgroJobers, la plateforme de l’emploi agricole au Cameroun. Inscris-toi avec mon code ${code} : ${link}`;
  return (
    <div className="ref-box">
      <b>Vous aussi, devenez ambassadeur Agrojobers</b>
      <p>Recommandez la plateforme autour de vous et soyez récompensé pour chaque profil validé, avec une visibilité prioritaire pour les meilleurs ambassadeurs. Votre code compte dès que votre profil est validé.</p>
      <div className="ref-code">{code}</div>
      <div className="ref-actions">
        <a className="btn" target="_blank" rel="noopener" href={`https://wa.me/?text=${encodeURIComponent(text)}`}>Partager sur WhatsApp</a>
        <button type="button" className="btn outline" onClick={() => { navigator.clipboard?.writeText(link); setCopied(true); }}>{copied ? 'Lien copié ✓' : 'Copier mon lien'}</button>
      </div>
      <small><a href="/ambassadeur">Comment ça marche ?</a></small>
    </div>
  );
}
