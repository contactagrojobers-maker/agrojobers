'use client';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

// Bouton « En savoir plus » + fenêtre avec tous les détails.
export default function Detail({ title, subtitle, image, tag, facts = [], chips = [], text, cta, ctaLabel }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => { if (open && ref.current && !ref.current.open) ref.current.showModal(); }, [open]);

  return (
    <>
      <button type="button" className="more-btn" onClick={() => setOpen(true)}>En savoir plus →</button>
      {open && createPortal(
        <dialog ref={ref} className="modal" onClose={() => setOpen(false)} onClick={e => e.target === ref.current && ref.current.close()}>
          <div className="modal-body">
            <button type="button" className="modal-x" aria-label="Fermer" onClick={() => ref.current.close()}>×</button>
            {image && <div className="modal-img"><img src={image} alt="" />{tag && <span className="tag">{tag}</span>}</div>}
            <h3>{title}</h3>
            {subtitle && <p className="sub">{subtitle}</p>}
            {facts.length > 0 && <dl className="facts">{facts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>}
            {chips.length > 0 && <div className="chips">{chips.map(c => <small key={c}>{c}</small>)}</div>}
            {text && <p className="long">{text}</p>}
            <a className="btn" href={cta} target="_blank" rel="noopener">{ctaLabel}</a>
          </div>
        </dialog>, document.body)}
    </>
  );
}
