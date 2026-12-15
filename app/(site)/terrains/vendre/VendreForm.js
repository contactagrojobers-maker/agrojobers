'use client';
import { useEffect, useState } from 'react';
import { memberDb } from '../../../../lib/memberClient.js';
import Turnstile, { resetTurnstile } from '../../../../components/Turnstile.js';
import { compress } from '../../../../lib/compress.js';

const REGIONS = ['Adamaoua', 'Centre', 'Est', 'Extrême-Nord', 'Littoral', 'Nord', 'Nord-Ouest', 'Ouest', 'Sud', 'Sud-Ouest'];
const Field = ({ label, name, ...p }) => <label>{label}<input name={name} {...p} /></label>;

export default function VendreForm({ fee }) {
  const [role, setRole] = useState('proprietaire');
  const [state, setState] = useState({ busy: false, msg: '' });
  const [done, setDone] = useState(false);
  const [logged, setLogged] = useState(false);
  useEffect(() => { memberDb().auth.getSession().then(({ data }) => setLogged(Boolean(data.session))); }, []);

  async function submit(e) {
    e.preventDefault();
    const form = e.currentTarget;
    setState({ busy: true, msg: '' });
    try {
      const data = new FormData(form);
      const photoFiles = data.getAll('photos').filter(f => f && f.size);
      const proofFiles = data.getAll('proofs').filter(f => f && f.size);
      if (photoFiles.length > 4) throw new Error('4 photos au maximum.');
      if (proofFiles.length > 5) throw new Error('5 pièces au maximum.');
      data.delete('photos'); data.delete('proofs');
      for (const f of photoFiles) { const b = await compress(f, 1000); data.append('photos', b, b.type === 'image/webp' ? 'p.webp' : 'p.jpg'); }
      for (const f of proofFiles) { const b = await compress(f, 1600); data.append('proofs', b, b.type === 'image/webp' ? 'd.webp' : 'd.jpg'); }
      const session = (await memberDb().auth.getSession()).data.session;
      const res = await fetch('/api/land', { method: 'POST', body: data, headers: session ? { Authorization: `Bearer ${session.access_token}` } : {} });
      const raw = await res.text();
      let json = null; try { json = JSON.parse(raw); } catch { /* réponse non JSON */ }
      if (!json) throw new Error('Le serveur n’a pas répondu correctement (erreur ' + res.status + '). Réessayez.');
      if (!json.ok) throw new Error(json.message);
      setDone(true);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (error) {
      resetTurnstile();
      setState({ busy: false, msg: error.message || 'Une erreur est survenue.' });
      return;
    }
    setState({ busy: false, msg: '' });
  }

  if (done) return (
    <div className="done">
      <div className="done-ico">✓</div>
      <h2>Annonce reçue !</h2>
      <p>L’équipe Agrojobers examine vos pièces justificatives. Si elles sont conformes, nous vous écrivons sur WhatsApp pour le paiement des frais de publication ({fee}). Votre annonce est publiée dès que le paiement est reçu.</p>
      <p>Vous pouvez à tout moment modifier ou supprimer votre annonce, ajouter des photos ou la marquer comme vendue depuis <b>Mon espace</b>{logged ? '' : ' (connexion avec votre numéro de téléphone et le mot de passe choisi)'}.</p>
      <p><a className="btn" href="/espace">Mon espace</a> <a className="btn outline" href="/terrains">Voir les terrains</a></p>
    </div>
  );

  return (
    <form onSubmit={submit} className="form-card">
      <input className="hp" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" />
      <label>Type de terrain
        <select name="kind"><option value="agricole">Terrain agricole</option><option value="habitation">Terrain d’habitation</option></select>
      </label>
      <label>Vous êtes
        <select name="seller_role" value={role} onChange={e => setRole(e.target.value)}>
          <option value="proprietaire">Propriétaire du terrain</option><option value="demarcheur">Démarcheur (je vends pour le compte du propriétaire)</option>
        </select>
      </label>
      <Field label="Titre de l’annonce" name="title" required maxLength="160" placeholder="Ex. 5 hectares de terre fertile près de Mbalmayo" />
      <div className="two">
        <Field label="Superficie" name="surface" inputMode="decimal" required placeholder="Ex. 5" />
        <label>Unité<select name="surface_unit"><option value="m2">m²</option><option value="ha">hectares</option></select></label>
      </div>
      <Field label="Prix demandé (FCFA)" name="price" inputMode="numeric" placeholder="Ex. 15000000" />
      <label className="check"><input type="checkbox" name="negotiable" /> Prix négociable</label>
      <Field label="Ville" name="city" /><Field label="Quartier ou lieu-dit" name="locality" />
      <label>Région<select name="region" required>{REGIONS.map(r => <option key={r}>{r}</option>)}</select></label>
      <label>Document de propriété
        <select name="title_type"><option value="titre_foncier">Titre foncier</option><option value="certificat_propriete">Certificat de propriété</option><option value="attestation_vente">Attestation de vente</option><option value="autre">Autre document</option></select>
      </label>
      <label>Description<textarea name="description" rows="5" maxLength="3000" placeholder="Accès, relief, eau, électricité, plantations existantes, voisinage…" /></label>
      <label>Photos du terrain (4 maximum)<input name="photos" type="file" accept="image/*" multiple /></label>

      <div className="proof-box">
        <b>Pièces justificatives (privées, vues uniquement par l’équipe)</b>
        <p className="muted" style={{ margin: '6px 0 0' }}>{role === 'demarcheur'
          ? 'Démarcheur : photographiez le titre foncier (ou le document de propriété), le mandat écrit du propriétaire et votre pièce d’identité (2 pièces au minimum).'
          : 'Propriétaire : photographiez le titre foncier (ou le document de propriété) et votre pièce d’identité.'}</p>
        <label>Photos des pièces (5 maximum)<input name="proofs" type="file" accept="image/*" multiple required /></label>
      </div>

      <Field label="Votre nom" name="seller_name" required />
      <Field label="Votre téléphone (WhatsApp de préférence)" name="phone" type="tel" required placeholder="+237 6XX XXX XXX" />
      {logged
        ? <p className="muted" style={{ margin: 0 }}>Vous êtes connecté(e) : l’annonce sera rattachée à votre compte et gérable depuis <a href="/espace">Mon espace</a>.</p>
        : <label>Choisissez un mot de passe (8 caractères minimum)<input name="password" type="text" minLength="8" required autoComplete="off" placeholder="Il vous servira à modifier ou supprimer votre annonce" /><small className="muted">Votre identifiant sera le téléphone saisi ci-dessus. Déjà inscrit sur Agrojobers ? <a href="/connexion">Connectez-vous d’abord</a>.</small></label>}
      <label className="check"><input type="checkbox" name="attest" required /> Je certifie que ces informations et ces pièces sont exactes et que j’ai le droit de vendre ce terrain. Je comprends que {fee} de frais de publication sont à payer après examen de mes pièces, qu’Agrojobers est un simple intermédiaire de mise en relation, n’est pas partie à la vente et ne garantit pas la validité du titre. J’accepte les <a href="/conditions" target="_blank" rel="noopener">conditions d’utilisation</a> et la <a href="/confidentialite" target="_blank" rel="noopener">politique de confidentialité</a>.</label>
      <Turnstile />
      <button className="btn" disabled={state.busy}>{state.busy ? 'Envoi en cours…' : 'Envoyer mon annonce'}</button>
      {state.msg && <div className="msg err">{state.msg}</div>}
    </form>
  );
}
