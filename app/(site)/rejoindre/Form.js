'use client';
import { useEffect, useState } from 'react';
import Ambassador from '../../../components/Ambassador.js';
import OfferFields from '../../../components/OfferFields.js';
import Turnstile, { resetTurnstile } from '../../../components/Turnstile.js';
import { compress } from '../../../lib/compress.js';

const REGIONS = ['Adamaoua', 'Centre', 'Est', 'Extrême-Nord', 'Littoral', 'Nord', 'Nord-Ouest', 'Ouest', 'Sud', 'Sud-Ouest'];
const Field = ({ label, name, ...p }) => <label>{label}<input name={name} {...p} /></label>;
const Region = () => <label>Région<select name="region" required>{REGIONS.map(r => <option key={r}>{r}</option>)}</select></label>;
const Level = ({ name }) => <label>Niveau<select name={name}><option value="ouvrier">Ouvrier</option><option value="technicien">Technicien</option><option value="ingenieur">Ingénieur</option><option value="autre">Autre</option></select></label>;

export default function Form() {
  const [kind, setKind] = useState('professional');
  const [state, setState] = useState({ busy: false, msg: '', detail: '' });
  const [done, setDone] = useState(null);
  const [copied, setCopied] = useState(false);
  const member = kind !== 'offer';
  const [ref, setRef] = useState('');
  // Arrivée par un lien de parrainage : le code est déjà rempli.
  useEffect(() => { const c = new URLSearchParams(window.location.search).get('ref'); if (c) setRef(c.slice(0, 20)); }, []);

  async function submit(e) {
    e.preventDefault();
    const form = e.currentTarget;
    setState({ busy: true, msg: '', detail: '' });
    try {
      const data = new FormData(form);
      data.set('kind', kind);
      const photo = await compress(data.get('photo'));
      photo ? data.set('photo', photo, photo.type === 'image/webp' ? 'photo.webp' : 'photo.jpg') : data.delete('photo');
      const password = String(data.get('password') ?? '');
      const res = await fetch('/api/submit', { method: 'POST', body: data });
      const raw = await res.text();
      let json = null;
      try { json = JSON.parse(raw); } catch { /* réponse non JSON : erreur serveur */ }
      if (!json) throw new Error('Le serveur n’a pas répondu correctement (erreur ' + res.status + '). Réessayez ou prévenez l’administrateur.');
      if (!json.ok) { const err = new Error(json.message); err.detail = json.detail; throw err; }
      setDone({ kind, login: json.login, password, code: json.code });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (error) {
      resetTurnstile();
      setState({ busy: false, msg: error.message || 'Une erreur est survenue.', detail: error.detail || '' });
      return;
    }
    setState({ busy: false, msg: '', detail: '' });
  }

  if (done) {
    const text = `Agrojobers\nIdentifiant : ${done.login}\nMot de passe : ${done.password}`;
    return (
      <div className="done">
        <div className="done-ico">✓</div>
        <h2>{done.kind === 'offer' ? 'Offre transmise !' : 'Inscription enregistrée !'}</h2>
        {done.login ? (
          <>
            <p>{done.kind === 'offer' ? 'Votre offre sera publiée après vérification par l’équipe Agrojobers. Votre compte employeur est créé : pour vos prochaines offres, il suffira de vous connecter.' : 'Votre dossier est en attente de validation par l’équipe Agrojobers. Une fois validé, il sera visible sur le site.'}</p>
            <div className="creds">
              <b>Sauvegardez précieusement vos informations de connexion</b>
              <p>Identifiant : <code>{done.login}</code></p>
              <p>Mot de passe : <code>{done.password}</code></p>
              <button className="btn" type="button" onClick={() => { navigator.clipboard?.writeText(text); setCopied(true); }}>{copied ? 'Copié ✓' : 'Copier mes informations'}</button>
              <small>Faites aussi une capture d’écran ou notez-les dans un endroit sûr. Elles ne seront pas affichées de nouveau.</small>
            </div>
            <div className="howto">
              <b>Comment vous connecter</b>
              <ol>
                <li>Gardez votre identifiant (votre numéro) et votre mot de passe : ils servent à vous connecter.</li>
                <li>L’équipe Agrojobers vérifie {done.kind === 'offer' ? 'votre offre' : 'votre dossier'} puis vous prévient par WhatsApp.</li>
                <li>Cliquez sur « Mon espace » en haut du site, saisissez votre numéro et votre mot de passe.</li>
                <li>{done.kind === 'offer' ? 'Publiez de nouvelles offres, et retirez-les dès que le poste est pourvu.' : 'Modifiez vos informations et votre photo quand vous le souhaitez.'}</li>
              </ol>
              <small>Vous pouvez déjà vous connecter maintenant pour suivre l’état de votre dossier.</small>
              <a className="btn" href="/connexion">Aller à la connexion</a>
            </div>
          </>
        ) : <p>Votre offre sera publiée après vérification par l’équipe Agrojobers.</p>}
        {done.code && <Ambassador code={done.code} />}
        <p><a className="btn outline" href="/">Retour à l’accueil</a></p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="form-card">
      <label>Je suis
        <select value={kind} onChange={e => setKind(e.target.value)}>
          <option value="professional">Un professionnel (personne)</option>
          <option value="provider">Une entreprise prestataire</option>
          <option value="offer">Un employeur avec une offre</option>
        </select>
      </label>
      <input className="hp" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" />

      {kind === 'professional' && <>
        <Field label="Nom complet" name="full_name" required />
        <Field label="Métier" name="job_title" required placeholder="Ex. Technicien d’élevage" />
        <Level name="level" />
        <Field label="Compétences (séparées par des virgules)" name="skills" placeholder="cacao, maraîchage" />
        <Field label="Années d’expérience" name="experience_years" type="number" min="0" max="60" />
        <Field label="Ville" name="city" required /><Region />
        <label>Présentation (quelques lignes sur votre parcours)<textarea name="bio" rows="4" maxLength="1500" /></label>
        <label className="check"><input type="checkbox" name="available_for_tasks" /> Disponible pour des tâches ponctuelles (défrichage, sarclage, nettoyage…)</label>
        <label>Photo (facultative)<input name="photo" type="file" accept="image/*" /></label>
      </>}
      {kind === 'provider' && <>
        <Field label="Nom de l’entreprise" name="company_name" required />
        <Field label="Personne à contacter" name="contact_name" required />
        <Field label="Services proposés (séparés par des virgules)" name="services" />
        <Field label="Ville" name="city" required /><Region />
        <label>Description de l’entreprise<textarea name="description" rows="4" maxLength="2000" /></label>
        <label className="check"><input type="checkbox" name="available_for_tasks" /> Disponible pour des tâches ponctuelles (défrichage, sarclage, nettoyage…)</label>
        <label>Logo (facultatif)<input name="photo" type="file" accept="image/*" /></label>
      </>}
      {kind === 'offer' && <>
        <OfferFields />
        <label>Description<textarea name="description" rows="5" maxLength="3000" required /></label>
        <Field label="Ville" name="city" /><Region />
        <Field label="Nom de l’employeur ou de l’entreprise" name="employer_name" required />
      </>}

      <Field label="Téléphone (ce sera votre identifiant)" name="phone" type="tel" required placeholder="+237 6XX XXX XXX" />
      {member && <label>Quelqu’un vous a recommandé Agrojobers ? (facultatif)<input name="referral" value={ref} onChange={e => setRef(e.target.value)} placeholder="Son code (AGRO-XXXX) ou son numéro de téléphone" maxLength="40" autoComplete="off" /><small className="muted">Il doit être inscrit sur Agrojobers. Cela lui permet d’être récompensé.</small></label>}
      {member && <Field label="WhatsApp (facultatif)" name="whatsapp" type="tel" placeholder="+237 6XX XXX XXX" />}
      {<Field label="Choisissez un mot de passe (8 caractères minimum)" name="password" type="text" minLength="8" required autoComplete="off" placeholder="Notez-le : il vous servira à vous connecter" />}
      <label className="check"><input type="checkbox" name="consent" required /> J’accepte les <a href="/conditions" target="_blank" rel="noopener">conditions d’utilisation</a> et la <a href="/confidentialite" target="_blank" rel="noopener">politique de confidentialité</a>, et que mes informations soient publiées sur le site selon ces règles.</label>
      <Turnstile />
      <button className="btn" disabled={state.busy}>{state.busy ? 'Envoi en cours…' : 'Envoyer mon dossier'}</button>
      {state.msg && <div className="msg err">{state.msg}{state.detail && <small style={{ display: 'block', marginTop: 6, opacity: .75 }}>Détail technique : {state.detail}</small>}</div>}
    </form>
  );
}
