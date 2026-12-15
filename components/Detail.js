'use client';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { publicClient } from '../lib/publicClient.js';
import Turnstile, { resetTurnstile } from './Turnstile.js';

// Bouton « En savoir plus » + fenêtre de détails.
// Avec `contact` : la demande est enregistrée (nom + téléphone) avant d'ouvrir WhatsApp.
export default function Detail({ title, subtitle, image, tag, facts = [], chips = [], text, cta, ctaLabel, contact, review, works, verified, photos = [] }) {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState('info');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [reviews, setReviews] = useState(null);
  const [gallery, setGallery] = useState([]);
  const ref = useRef(null);
  useEffect(() => { if (open && ref.current && !ref.current.open) ref.current.showModal(); }, [open]);
  useEffect(() => {
    if (!open || !review) return;
    publicClient().from('public_reviews').select('id, rating, comment, created_at, author_display')
      .eq('target_kind', review.kind).eq('target_id', review.id).order('created_at', { ascending: false }).limit(20)
      .then(({ data }) => setReviews(data ?? []));
  }, [open, review]);
  useEffect(() => {
    if (!open || !works) return;
    fetch(`/api/works?kind=${works.kind}&id=${works.id}`).then(r => r.json()).then(j => setGallery(j.works ?? [])).catch(() => {});
  }, [open, works]);
  const onClose = () => { setOpen(false); setStep('info'); setErr(''); };

  async function send(e, isReview = false) {
    e.preventDefault();
    setBusy(true); setErr('');
    try {
      const fd = new FormData(e.currentTarget);
      if (isReview) { fd.set('kind', 'review'); fd.set('target_kind', review.kind); fd.set('target_id', review.id); }
      else { fd.set('kind', 'contact'); fd.set('target_kind', contact.kind); fd.set('target_id', contact.id); }
      const res = await fetch('/api/submit', { method: 'POST', body: fd });
      const raw = await res.text();
      let json = null;
      try { json = JSON.parse(raw); } catch { /* non JSON */ }
      if (!json) throw new Error('Le serveur n’a pas répondu correctement. Réessayez.');
      if (!json.ok) throw new Error(json.message);
      setStep(isReview ? 'reviewed' : 'done');
    } catch (error) { setErr(error.message); resetTurnstile(); }
    setBusy(false);
  }

  return (
    <>
      <button type="button" className="more-btn" onClick={() => setOpen(true)}>En savoir plus →</button>
      {open && createPortal(
        <dialog ref={ref} className="modal" onClose={onClose} onClick={e => e.target === ref.current && ref.current.close()}>
          <div className="modal-body">
            <button type="button" className="modal-x" aria-label="Fermer" onClick={() => ref.current.close()}>×</button>
            {image && <div className="modal-img"><img src={image} alt="" />{tag && <span className="tag">{tag}</span>}</div>}
            <h3>{title}</h3>
            {subtitle && <p className="sub">{subtitle}</p>}
            {facts.length > 0 && <dl className="facts">{facts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>}
            {chips.length > 0 && <div className="chips">{chips.map(c => <small key={c}>{c}</small>)}</div>}
            {verified && <span className="badge-ok">✓ Diplôme vérifié par l’équipe Agrojobers</span>}
            {text && <p className="long">{text}</p>}
            {photos.length > 0 && (
              <div className="gallery">
                <b>Photos</b>
                <div>{photos.map(u => <figure key={u}><img src={u} alt="" loading="lazy" /></figure>)}</div>
              </div>
            )}
            {gallery.length > 0 && (
              <div className="gallery">
                <b>Réalisations</b>
                <div>{gallery.map(w => <figure key={w.id}><img src={w.url} alt={w.title} loading="lazy" /><figcaption>{w.title}</figcaption></figure>)}</div>
              </div>
            )}

            {review && step === 'info' && (
              <div className="reviews">
                <b>Avis{reviews?.length ? ` (${reviews.length})` : ''}</b>
                {reviews && !reviews.length && <p className="muted">Aucun avis pour le moment.</p>}
                {(reviews ?? []).map(r => (
                  <div className="review" key={r.id}>
                    <span className="stars"><span>{'★'.repeat(Math.floor(r.rating))}{r.rating % 1 ? '⯨' : ''}</span> {String(r.rating).replace('.', ',')}</span>
                    <p>{r.comment}</p>
                    <small>{r.author_display} · {new Date(r.created_at).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })}</small>
                  </div>
                ))}
                <button type="button" className="btn outline sm" onClick={() => setStep('review')}>Donner un avis</button>
              </div>
            )}

            {step === 'info' && (contact
              ? <button type="button" className="btn" onClick={() => setStep('form')}>{ctaLabel}</button>
              : <a className="btn" href={cta} target="_blank" rel="noopener">{ctaLabel}</a>)}

            {step === 'form' && (
              <form className="cform" onSubmit={send}>
                <p className="muted" style={{ margin: '0 0 4px' }}>Laissez vos coordonnées : l’équipe Agrojobers vous met en relation.</p>
                <input className="hp" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" />
                <label>Votre nom<input name="requester_name" required /></label>
                <label>Votre téléphone<input name="phone" type="tel" required placeholder="+237 6XX XXX XXX" /></label>
                <label>Message (facultatif)<textarea name="message" rows="3" maxLength="1000" placeholder="Poste à pourvoir, lieu, date de début…" /></label>
                <Turnstile />
                <button className="btn" disabled={busy}>{busy ? 'Envoi…' : 'Envoyer ma demande'}</button>
                {err && <div className="msg err">{err}</div>}
              </form>
            )}

            {step === 'review' && (
              <form className="cform" onSubmit={e => send(e, true)}>
                <p className="muted" style={{ margin: '0 0 4px' }}>Votre avis est relu par l’équipe avant d’être publié. Votre téléphone sert uniquement à limiter les faux avis : il n’est jamais affiché. Un seul avis par personne.</p>
                <input className="hp" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" />
                <label>Note
                  <select name="rating" defaultValue="4" required>
                    {[5, 4.5, 4, 3.5, 3, 2.5, 2, 1.5, 1].map(n => <option key={n} value={n}>{String(n).replace('.', ',')} / 5</option>)}
                  </select>
                </label>
                <label>Votre nom<input name="author_name" required /></label>
                <label>Votre téléphone<input name="phone" type="tel" required placeholder="+237 6XX XXX XXX" /></label>
                <label>E-mail (facultatif)<input name="author_email" type="email" /></label>
                <label>Votre commentaire (20 caractères minimum)<textarea name="comment" rows="4" minLength="20" maxLength="1000" required placeholder="Comment s’est passée votre expérience ?" /></label>
                <Turnstile />
                <button className="btn" disabled={busy}>{busy ? 'Envoi…' : 'Envoyer mon avis'}</button>
                {err && <div className="msg err">{err}</div>}
              </form>
            )}

            {step === 'reviewed' && <div className="msg">Merci ! Votre avis a été reçu et sera publié après vérification par l’équipe.</div>}

            {step === 'done' && (
              <div className="cform">
                <div className="msg">Demande enregistrée ✓ Notre équipe vous répond rapidement. Vous pouvez aussi nous écrire directement :</div>
                <a className="btn" href={cta} target="_blank" rel="noopener">Continuer sur WhatsApp</a>
              </div>
            )}
          </div>
        </dialog>, document.body)}
    </>
  );
}
