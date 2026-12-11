'use client';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

// Bouton « En savoir plus » + fenêtre de détails.
// Avec `contact` : la demande est enregistrée (nom + téléphone) avant d'ouvrir WhatsApp.
export default function Detail({ title, subtitle, image, tag, facts = [], chips = [], text, cta, ctaLabel, contact }) {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState('info');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const ref = useRef(null);
  useEffect(() => { if (open && ref.current && !ref.current.open) ref.current.showModal(); }, [open]);
  const onClose = () => { setOpen(false); setStep('info'); setErr(''); };

  async function send(e) {
    e.preventDefault();
    setBusy(true); setErr('');
    try {
      const fd = new FormData(e.currentTarget);
      fd.set('kind', 'contact'); fd.set('target_kind', contact.kind); fd.set('target_id', contact.id);
      const res = await fetch('/api/submit', { method: 'POST', body: fd });
      const raw = await res.text();
      let json = null;
      try { json = JSON.parse(raw); } catch { /* non JSON */ }
      if (!json) throw new Error('Le serveur n’a pas répondu correctement. Réessayez.');
      if (!json.ok) throw new Error(json.message);
      setStep('done');
    } catch (error) { setErr(error.message); }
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
            {text && <p className="long">{text}</p>}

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
                <button className="btn" disabled={busy}>{busy ? 'Envoi…' : 'Envoyer ma demande'}</button>
                {err && <div className="msg err">{err}</div>}
              </form>
            )}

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
