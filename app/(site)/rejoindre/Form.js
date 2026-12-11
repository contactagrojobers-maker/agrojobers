'use client';
import { useState } from 'react';
import Script from 'next/script';

const SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
const Field = ({ label, name, ...p }) => <label>{label}<input name={name} {...p} /></label>;

// Réduit la photo à 800 px max, en WebP : environ 100 Ko au lieu de plusieurs Mo.
async function compress(file) {
  if (!file || !file.size) return null;
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, 800 / Math.max(bmp.width, bmp.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bmp.width * scale); canvas.height = Math.round(bmp.height * scale);
  canvas.getContext('2d').drawImage(bmp, 0, 0, canvas.width, canvas.height);
  return new Promise(r => canvas.toBlob(b => r(b), 'image/webp', 0.8));
}

export default function Form() {
  const [kind, setKind] = useState('professional');
  const [state, setState] = useState({ busy: false, msg: '', err: false });

  async function submit(e) {
    e.preventDefault();
    const form = e.currentTarget;
    setState({ busy: true, msg: '', err: false });
    try {
      const data = new FormData(form);
      data.set('kind', kind);
      const photo = await compress(data.get('photo'));
      photo ? data.set('photo', photo, 'photo.webp') : data.delete('photo');
      const res = await fetch('/api/submit', { method: 'POST', body: data });
      const json = await res.json();
      if (!json.ok) throw new Error(json.message);
      form.reset();
      setState({ busy: false, msg: 'Merci ! Votre dossier est transmis. Il sera publié après validation par l’équipe Agrojobers.', err: false });
    } catch (error) {
      setState({ busy: false, msg: error.message || 'Une erreur est survenue.', err: true });
    }
  }

  const regions = ['Adamaoua', 'Centre', 'Est', 'Extrême-Nord', 'Littoral', 'Nord', 'Nord-Ouest', 'Ouest', 'Sud', 'Sud-Ouest'];
  const Region = () => <label>Région<select name="region" required>{regions.map(r => <option key={r}>{r}</option>)}</select></label>;
  const Level = ({ name }) => <label>Niveau<select name={name}><option value="ouvrier">Ouvrier</option><option value="technicien">Technicien</option><option value="ingenieur">Ingénieur</option><option value="autre">Autre</option></select></label>;

  return (
    <form onSubmit={submit} className="form-card">
      {SITE_KEY && <Script src="https://challenges.cloudflare.com/turnstile/v0/api.js" async defer />}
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
        <label>Présentation<textarea name="bio" rows="4" maxLength="1500" /></label>
        <label>Photo (facultative)<input name="photo" type="file" accept="image/*" /></label>
      </>}
      {kind === 'provider' && <>
        <Field label="Nom de l’entreprise" name="company_name" required />
        <Field label="Personne à contacter" name="contact_name" required />
        <Field label="Services proposés (séparés par des virgules)" name="services" />
        <Field label="Ville" name="city" required /><Region />
        <label>Description<textarea name="description" rows="4" maxLength="2000" /></label>
        <label>Logo (facultatif)<input name="photo" type="file" accept="image/*" /></label>
      </>}
      {kind === 'offer' && <>
        <Field label="Intitulé du poste" name="title" required />
        <Level name="wanted_level" />
        <label>Description<textarea name="description" rows="5" maxLength="3000" required /></label>
        <Field label="Ville" name="city" /><Region />
        <Field label="Nom de l’employeur ou de l’entreprise" name="employer_name" required />
      </>}

      <Field label="Téléphone" name="phone" type="tel" required placeholder="+237 6XX XXX XXX" />
      {kind !== 'offer' && <Field label="WhatsApp (facultatif)" name="whatsapp" type="tel" placeholder="+237 6XX XXX XXX" />}
      {SITE_KEY && <div className="cf-turnstile" data-sitekey={SITE_KEY} />}
      <button className="btn" disabled={state.busy}>{state.busy ? 'Envoi en cours…' : 'Envoyer mon dossier'}</button>
      {state.msg && <div className={`msg ${state.err ? 'err' : ''}`}>{state.msg}</div>}
    </form>
  );
}
