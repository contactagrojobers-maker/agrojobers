'use client';
import { useCallback, useEffect, useState } from 'react';
import { money, surface } from '../../lib/format.js';

import { sign } from '../../lib/whatsapp.js';
const digits = v => String(v ?? '').replace(/\D/g, '');
const KIND = { agricole: 'Terrain agricole', habitation: 'Terrain d’habitation' };
const ROLE = { proprietaire: 'Propriétaire', demarcheur: 'Démarcheur' };
const TITLE = { titre_foncier: 'Titre foncier', certificat_propriete: 'Certificat de propriété', attestation_vente: 'Attestation de vente', autre: 'Autre document' };
const STATUS = { pending: 'À examiner', docs_ok: 'Pièces vérifiées · paiement attendu', published: 'Publié', rejected: 'Refusé', sold: 'Vendu / retiré' };
const DAY = 864e5;

export default function Land({ db, setMsg }) {
  const [rows, setRows] = useState(null);
  const [files, setFiles] = useState({});
  const [urls, setUrls] = useState({});
  const [fee, setFee] = useState(25000);
  const [filter, setFilter] = useState('');

  const load = useCallback(async () => {
    const { data, error } = await db.from('land_listings').select('*').order('created_at', { ascending: false }).limit(200);
    if (error) return setMsg('Terrains indisponibles : ' + error.message + ' (le SQL 0011 a-t-il été exécuté ?)');
    setMsg('');
    setRows(data ?? []);
    const { data: set } = await db.from('app_settings').select('value').eq('key', 'land_fee_xaf').maybeSingle();
    if (set) setFee(Number(set.value) || 25000);
    const ids = (data ?? []).map(r => r.id);
    if (!ids.length) return;
    const { data: fl } = await db.from('land_files').select('id, listing_id, kind, file_path').in('listing_id', ids);
    const by = {};
    for (const f of fl ?? []) (by[f.listing_id] ??= []).push(f);
    setFiles(by);
    const paths = (fl ?? []).map(f => f.file_path);
    if (paths.length) {
      const { data: signed } = await db.storage.from('media').createSignedUrls(paths, 900);
      setUrls(Object.fromEntries((signed ?? []).map(u => [u.path, u.signedUrl])));
    }
  }, [db, setMsg]);
  useEffect(() => { load(); }, [load]);

  const update = async (id, patch) => { const { error } = await db.from('land_listings').update(patch).eq('id', id); error ? setMsg(error.message) : load(); };
  const remove = async r => {
    if (!confirm('Supprimer définitivement cette annonce et ses fichiers ?')) return;
    const paths = (files[r.id] ?? []).map(f => f.file_path);
    if (paths.length) await db.storage.from('media').remove(paths);
    const { error } = await db.from('land_listings').delete().eq('id', r.id);
    error ? setMsg(error.message) : load();
  };
  const wa = (r, text) => { const n = digits(r.seller_phone); return n ? `https://wa.me/${n}?text=${encodeURIComponent(sign(text))}` : null; };
  const askPayment = r => `Bonjour ${r.seller_name}, c’est l’équipe Agrojobers. Vos pièces pour le terrain « ${r.title} » ont été vérifiées. Pour publier l’annonce pendant 90 jours, les frais de publication sont de ${money(String(fee))}, à régler par Mobile Money. Je vous envoie le numéro de paiement dès votre accord. Merci !`;
  const published = r => `Bonjour ${r.seller_name}, votre annonce « ${r.title} » est maintenant publiée sur Agrojobers (https://agrojobers.vercel.app/terrains) pour 90 jours. Prévenez-nous dès que le terrain est vendu.`;

  if (!rows) return <p className="muted">Chargement…</p>;
  const shown = rows.filter(r => !filter || r.status === filter);
  const revenue = rows.filter(r => r.paid_at).reduce((n, r) => n + (r.fee_xaf || 0), 0);
  return (
    <>
      <div className="stat-cards">
        <div><b>{rows.filter(r => r.status === 'pending').length}</b><span>à examiner</span></div>
        <div><b>{rows.filter(r => r.status === 'docs_ok').length}</b><span>paiement attendu</span></div>
        <div><b>{rows.filter(r => r.status === 'published').length}</b><span>annonces publiées</span></div>
        <div className="money"><b>{money(String(revenue))}</b><span>frais encaissés ({rows.filter(r => r.paid_at).length} annonce(s))</span></div>
      </div>
      <div className="stat-period">
        {[['', 'Toutes'], ['pending', 'À examiner'], ['docs_ok', 'Paiement attendu'], ['published', 'Publiées'], ['sold', 'Vendues'], ['rejected', 'Refusées']].map(([k, v]) => <button key={k} className={`adm-btn ${filter === k ? '' : 'alt'}`} onClick={() => setFilter(k)}>{v}</button>)}
      </div>
      {shown.length === 0 && <p className="muted">Aucune annonce.</p>}
      {shown.map(r => {
        const fl = files[r.id] ?? [];
        return (
          <div className="adm-row" key={r.id}>
            <div className="top-line"><b>{r.title}</b><em className={r.status === 'published' ? 'approved' : r.status}>{STATUS[r.status]}</em><em>{KIND[r.kind]}</em><em>{ROLE[r.seller_role]}</em></div>
            <small><b>Superficie</b> : {surface(r.surface_m2)} · <b>Prix</b> : {r.price_xaf ? money(String(r.price_xaf)) : '—'}{r.negotiable ? ' (négociable)' : ''} · <b>Lieu</b> : {[r.locality, r.city, r.region].filter(Boolean).join(', ')}</small>
            <small><b>Vendeur</b> : {r.seller_name} · {r.seller_phone} · <b>Document</b> : {TITLE[r.title_type] ?? '—'}</small>
            {r.description && <small>{r.description}</small>}
            {r.paid_at && <small><b>Payé</b> : {money(String(r.fee_xaf))} le {new Date(r.paid_at).toLocaleDateString('fr-FR')}{r.expires_at ? ` · en ligne jusqu’au ${new Date(r.expires_at).toLocaleDateString('fr-FR')}` : ''}</small>}
            <div className="land-files">
              {fl.filter(f => f.kind === 'proof').map((f, i) => urls[f.file_path] && <a key={f.id} href={urls[f.file_path]} target="_blank" rel="noopener" title="Pièce justificative (privée)"><img src={urls[f.file_path]} alt="" /><span>Pièce {i + 1}</span></a>)}
              {fl.filter(f => f.kind === 'photo').map((f, i) => urls[f.file_path] && <a key={f.id} href={urls[f.file_path]} target="_blank" rel="noopener" title="Photo publique"><img src={urls[f.file_path]} alt="" /><span>Photo {i + 1}</span></a>)}
            </div>
            <div className="act">
              {r.status === 'pending' && <button className="adm-btn" onClick={() => update(r.id, { status: 'docs_ok' })}>Pièces vérifiées</button>}
              {(r.status === 'pending' || r.status === 'docs_ok') && <button className="adm-btn alt" onClick={() => update(r.id, { status: 'rejected' })}>Refuser</button>}
              {r.status === 'docs_ok' && <>
                <form className="pay" onSubmit={e => { e.preventDefault(); const amount = Math.round(Number(new FormData(e.currentTarget).get('amount'))); if (!(amount > 0)) return setMsg('Saisissez le montant encaissé.');
                  update(r.id, { status: 'published', fee_xaf: amount, paid_at: new Date().toISOString(), published_at: new Date().toISOString(), expires_at: new Date(Date.now() + 90 * DAY).toISOString() }); }}>
                  <input name="amount" type="number" min="1" step="500" defaultValue={fee} />
                  <button className="adm-btn">Paiement reçu → publier 90 jours</button>
                </form>
                {wa(r, askPayment(r)) && <a className="adm-btn wa" target="_blank" rel="noopener" href={wa(r, askPayment(r))}>Demander le paiement par WhatsApp</a>}
              </>}
              {r.status === 'published' && <>
                <button className="adm-btn" onClick={() => update(r.id, { expires_at: new Date(Math.max(Date.now(), new Date(r.expires_at).getTime()) + 90 * DAY).toISOString() })}>Prolonger 90 jours</button>
                <button className="adm-btn alt" onClick={() => update(r.id, { status: 'sold' })}>Marquer vendu / retirer</button>
                {wa(r, published(r)) && <a className="adm-btn wa" target="_blank" rel="noopener" href={wa(r, published(r))}>Prévenir le vendeur</a>}
              </>}
              {(r.status === 'rejected' || r.status === 'sold') && <button className="adm-btn alt" onClick={() => update(r.id, { status: 'pending' })}>Rouvrir</button>}
              <button className="adm-btn alt" onClick={() => remove(r)}>Supprimer</button>
            </div>
          </div>
        );
      })}
    </>
  );
}
