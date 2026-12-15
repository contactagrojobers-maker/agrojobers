'use client';
import { useCallback, useEffect, useState } from 'react';
import { memberDb } from '../../../lib/memberClient.js';
import OfferFields from '../../../components/OfferFields.js';
import { compress } from '../../../lib/compress.js';
import { money } from '../../../lib/format.js';

const REGIONS = ['Adamaoua', 'Centre', 'Est', 'Extrême-Nord', 'Littoral', 'Nord', 'Nord-Ouest', 'Ouest', 'Sud', 'Sud-Ouest'];
const STATUS = {
  pending: ['En attente de validation', 'Votre profil sera visible sur le site après validation par l’équipe Agrojobers.'],
  approved: ['Profil publié', 'Votre profil est visible sur le site. Vos modifications apparaissent en une minute environ.'],
  rejected: ['Profil non retenu', 'Contactez l’équipe Agrojobers sur WhatsApp pour en savoir plus.'],
};
const DOC_STATUS = { pending: 'En attente', approved: 'Validé', rejected: 'Refusé' };
const OFFER_STATUS = { pending: 'En attente', approved: 'Publiée', rejected: 'Refusée' };
const F = ({ label, name, value, ...p }) => <label>{label}<input name={name} defaultValue={value ?? ''} {...p} /></label>;
const Region = ({ value }) => <label>Région<select name="region" defaultValue={value} required>{REGIONS.map(r => <option key={r}>{r}</option>)}</select></label>;

export default function Espace() {
  const db = memberDb();
  const [data, setData] = useState(null);
  const [state, setState] = useState({ busy: false, msg: '', err: false });
  const [pw, setPw] = useState('');

  const token = useCallback(async () => (await db.auth.getSession()).data.session?.access_token, [db]);

  const parse = async res => {
    const raw = await res.text();
    try { return JSON.parse(raw); } catch { return null; }
  };

  const load = useCallback(async () => {
    const t = await token();
    if (!t) { window.location.href = '/connexion'; return; }
    const res = await fetch('/api/member', { headers: { Authorization: `Bearer ${t}` } });
    if (res.status === 401) { await db.auth.signOut(); window.location.href = '/connexion'; return; }
    const json = await parse(res);
    setData(json?.ok ? json : { error: json?.message || 'Impossible de charger votre profil.' });
  }, [db, token]);
  useEffect(() => { load(); }, [load]);

  async function save(e) {
    e.preventDefault();
    setState({ busy: true, msg: '', err: false });
    try {
      const fd = new FormData(e.currentTarget);
      const photo = await compress(fd.get('photo'));
      photo ? fd.set('photo', photo, photo.type === 'image/webp' ? 'photo.webp' : 'photo.jpg') : fd.delete('photo');
      const res = await fetch('/api/member', { method: 'POST', headers: { Authorization: `Bearer ${await token()}` }, body: fd });
      const json = await parse(res);
      if (!json) throw new Error('Le serveur n’a pas répondu correctement (erreur ' + res.status + ').');
      if (!json.ok) throw new Error(json.message + (json.detail ? ` (${json.detail})` : ''));
      setData(json);
      setState({ busy: false, msg: 'Modifications enregistrées ✓', err: false });
    } catch (error) {
      setState({ busy: false, msg: error.message, err: true });
    }
  }

  async function post(fd) {
    const res = await fetch('/api/member', { method: 'POST', headers: { Authorization: `Bearer ${await token()}` }, body: fd });
    const json = await parse(res);
    if (!json) throw new Error('Le serveur n’a pas répondu correctement (erreur ' + res.status + ').');
    if (!json.ok) throw new Error(json.message + (json.detail ? ` (${json.detail})` : ''));
    return json;
  }

  async function createOffer(e) {
    e.preventDefault();
    const form = e.currentTarget;
    setState({ busy: true, msg: '', err: false });
    try {
      const fd = new FormData(form);
      fd.set('action', 'offer_create');
      setData(await post(fd));
      form.reset();
      setState({ busy: false, msg: 'Offre envoyée ✓', err: false });
    } catch (error) { setState({ busy: false, msg: error.message, err: true }); }
  }

  async function offerAction(action, id, confirmText) {
    if (confirmText && !confirm(confirmText)) return;
    const fd = new FormData();
    fd.set('action', action); fd.set('offer_id', id);
    try { setData(await post(fd)); setState({ busy: false, msg: '', err: false }); } catch (error) { setState({ busy: false, msg: error.message, err: true }); }
  }

  async function addDoc(e) {
    e.preventDefault();
    const form = e.currentTarget;
    setState({ busy: true, msg: '', err: false });
    try {
      const fd = new FormData(form);
      const img = await compress(fd.get('doc_file'), 1400);
      if (!img) throw new Error('Choisissez une image.');
      fd.set('doc_file', img, img.type === 'image/webp' ? 'doc.webp' : 'doc.jpg');
      fd.set('action', 'doc_add');
      setData(await post(fd));
      form.reset();
      setState({ busy: false, msg: 'Document envoyé ✓ Il sera examiné par l’équipe.', err: false });
    } catch (error) { setState({ busy: false, msg: error.message, err: true }); }
  }

  async function removeDoc(id) {
    if (!confirm('Supprimer ce document ?')) return;
    const fd = new FormData();
    fd.set('action', 'doc_delete'); fd.set('doc_id', id);
    try { setData(await post(fd)); } catch (error) { setState({ busy: false, msg: error.message, err: true }); }
  }

  async function removeOffer(id) {
    if (!confirm('Supprimer définitivement cette offre ?')) return;
    const fd = new FormData();
    fd.set('action', 'offer_delete'); fd.set('offer_id', id);
    try { setData(await post(fd)); } catch (error) { setState({ busy: false, msg: error.message, err: true }); }
  }

  async function changePassword(e) {
    e.preventDefault();
    if (pw.length < 8) return setState({ busy: false, msg: 'Le mot de passe doit contenir au moins 8 caractères.', err: true });
    const { error } = await db.auth.updateUser({ password: pw });
    setState(error ? { busy: false, msg: 'Changement impossible. Reconnectez-vous puis réessayez.', err: true } : { busy: false, msg: 'Mot de passe modifié ✓ Notez-le bien.', err: false });
    if (!error) setPw('');
  }

  if (!data) return <p className="muted">Chargement…</p>;
  if (data.error) return <div className="msg err">{data.error} <a href="/connexion">Se reconnecter</a></div>;

  const p = data.profile;
  if (data.kind === 'seller') return (
    <div className="espace">
      <div className="status approved"><b>Espace vendeur de terrains</b><span>Gérez ici vos annonces. Identifiant de connexion : {p.phone || 'votre numéro'}.</span></div>
      <Lands lands={data.lands ?? []} post={post} setData={setData} setState={setState} state={state} compress={compress} />
      <form className="form-card" onSubmit={changePassword}>
        <b>Changer mon mot de passe</b>
        <label>Nouveau mot de passe (8 caractères minimum)<input type="text" value={pw} onChange={e => setPw(e.target.value)} autoComplete="off" /></label>
        <button className="btn outline">Modifier le mot de passe</button>
        {state.msg && <div className={`msg ${state.err ? 'err' : ''}`}>{state.msg}</div>}
      </form>
      <p><button className="btn outline" onClick={async () => { await db.auth.signOut(); window.location.href = '/'; }}>Se déconnecter</button></p>
    </div>
  );
  const [label, hint] = STATUS[p.status] ?? STATUS.pending;
  const isPro = data.kind === 'professional';
  const isEmployer = data.kind === 'employer';
  const statusText = isEmployer ? ['Compte employeur actif', p.trusted ? 'Employeur de confiance : vos offres sont publiées immédiatement.' : 'Vos offres sont publiées après validation par l’équipe Agrojobers.'] : null;

  return (
    <div className="espace">
      <div className={`status ${isEmployer ? 'approved' : p.status}`}><b>{statusText ? statusText[0] : label}</b><span>{statusText ? statusText[1] : hint}</span></div>

      <form className="form-card" onSubmit={save} key={p.updated_at}>
        <div className="cur-photo">
          {data.photoUrl ? <img src={data.photoUrl} alt="" /> : <span>{isPro ? 'Aucune photo' : 'Aucun logo'}</span>}
        </div>
        <label>{isPro ? 'Changer ma photo' : 'Changer mon logo'}<input name="photo" type="file" accept="image/*" /></label>

        {isEmployer ? <>
          <F label="Nom de l’employeur ou de l’entreprise" name="name" value={p.name} required />
          <F label="Ville" name="city" value={p.city} /><Region value={p.region} />
        </> : isPro ? <>
          <F label="Nom complet" name="full_name" value={p.full_name} required />
          <F label="Métier" name="job_title" value={p.job_title} required />
          <label>Niveau<select name="level" defaultValue={p.level}><option value="ouvrier">Ouvrier</option><option value="technicien">Technicien</option><option value="ingenieur">Ingénieur</option><option value="autre">Autre</option></select></label>
          <F label="Compétences (séparées par des virgules)" name="skills" value={(p.skills ?? []).join(', ')} />
          <F label="Années d’expérience" name="experience_years" type="number" min="0" max="60" value={p.experience_years} />
          <F label="Ville" name="city" value={p.city} required /><Region value={p.region} />
          <label className="check"><input type="checkbox" name="available_for_tasks" defaultChecked={Boolean(p.available_for_tasks)} /> Disponible pour des tâches ponctuelles (défrichage, sarclage, nettoyage…)</label>
          <label>Présentation<textarea name="bio" rows="5" maxLength="1500" defaultValue={p.bio ?? ''} /></label>
        </> : <>
          <F label="Nom de l’entreprise" name="company_name" value={p.company_name} required />
          <F label="Personne à contacter" name="contact_name" value={p.contact_name} required />
          <F label="Services proposés (séparés par des virgules)" name="services" value={(p.services ?? []).join(', ')} />
          <F label="Ville" name="city" value={p.city} required /><Region value={p.region} />
          <label className="check"><input type="checkbox" name="available_for_tasks" defaultChecked={Boolean(p.available_for_tasks)} /> Disponible pour des tâches ponctuelles (défrichage, sarclage, nettoyage…)</label>
          <label>Description<textarea name="description" rows="5" maxLength="2000" defaultValue={p.description ?? ''} /></label>
        </>}
        <F label="WhatsApp (facultatif)" name="whatsapp" type="tel" value={p.whatsapp} placeholder="+237 6XX XXX XXX" />
        <p className="muted" style={{ fontSize: 13 }}>Identifiant de connexion : <b>{p.phone}</b> (non modifiable).</p>
        <button className="btn" disabled={state.busy}>{state.busy ? 'Enregistrement…' : 'Enregistrer mes modifications'}</button>
        {state.msg && <div className={`msg ${state.err ? 'err' : ''}`}>{state.msg}</div>}
      </form>

      {!isEmployer && (
        <div className="form-card">
          <b>Mes réalisations et mes diplômes</b>
          <p className="muted" style={{ margin: 0 }}>Les <b>réalisations</b> (photos de votre travail) sont publiées sur votre profil après validation. Les <b>diplômes</b> ne sont vus que par l’équipe Agrojobers : une fois vérifiés, votre profil reçoit le badge « Diplôme vérifié ».</p>
          {(data.docs ?? []).length === 0 && <p className="muted">Aucun document pour le moment.</p>}
          <div className="doc-grid">
            {(data.docs ?? []).map(d => (
              <div className="doc" key={d.id}>
                {d.url && <img src={d.url} alt="" />}
                <b>{d.title}</b>
                <small>{d.kind === 'diploma' ? 'Diplôme (privé)' : 'Réalisation'} · {DOC_STATUS[d.status] ?? d.status}</small>
                <button type="button" className="btn outline sm" onClick={() => removeDoc(d.id)}>Supprimer</button>
              </div>
            ))}
          </div>
          <form onSubmit={addDoc} className="cform">
            <label>Type
              <select name="doc_kind"><option value="work">Réalisation (photo publique après validation)</option><option value="diploma">Diplôme ou certificat (privé)</option></select>
            </label>
            <F label="Titre" name="doc_title" required maxLength="120" placeholder="Ex. Licence en agronomie, ou Verger de 5 hectares" />
            <label>Image<input name="doc_file" type="file" accept="image/*" required /></label>
            <button className="btn" disabled={state.busy}>Ajouter</button>
          </form>
        </div>
      )}

      {isEmployer && (
        <>
          <div className="form-card">
            <b>Mes offres</b>
            {(data.offers ?? []).length === 0 && <p className="muted">Vous n’avez pas encore publié d’offre.</p>}
            {(data.offers ?? []).map(o => {
              const closed = Boolean(o.closed_at);
              const expired = !closed && new Date(o.expires_at) <= new Date();
              const label = closed ? 'Poste pourvu' : expired ? 'Expirée' : (OFFER_STATUS[o.status] ?? o.status);
              const cls = closed || expired ? 'rejected' : o.status;
              return (
                <div className="offer-row" key={o.id}>
                  <div><b>{o.title}</b><small>{[o.kind === 'task' ? ('Tâche · ' + (o.task_type || '')) : o.contract_type, o.city || o.region].filter(Boolean).join(' · ')}{!closed && !expired && o.status === 'approved' && o.expires_at ? ` · en ligne jusqu’au ${new Date(o.expires_at).toLocaleDateString('fr-FR')}` : ''}</small></div>
                  <em className={cls}>{label}</em>
                  <div className="offer-act">
                    {!closed && !expired && <button type="button" className="btn outline sm" onClick={() => offerAction('offer_close', o.id, 'Le poste est pourvu ? L’offre sera retirée du site.')}>Poste pourvu</button>}
                    {!closed && <button type="button" className="btn outline sm" onClick={() => offerAction('offer_extend', o.id)}>Prolonger 60 jours</button>}
                    {(closed || expired) && <button type="button" className="btn outline sm" onClick={() => offerAction('offer_reopen', o.id)}>Republier</button>}
                    <button type="button" className="btn outline sm" onClick={() => removeOffer(o.id)}>Supprimer</button>
                  </div>
                </div>
              );
            })}
          </div>
          <form className="form-card" onSubmit={createOffer}>
            <b>Publier une annonce (offre ou tâche ponctuelle)</b>
            <OfferFields />
            <F label="Ville" name="city" /><Region value={p.region} />
            <label>Description<textarea name="description" rows="5" maxLength="3000" required /></label>
            <button className="btn" disabled={state.busy}>Publier l’offre</button>
          </form>
        </>
      )}

      {(data.lands ?? []).length > 0 && <Lands lands={data.lands} post={post} setData={setData} setState={setState} state={state} compress={compress} />}

      {data.referral && <Referral r={data.referral} />}

      <form className="form-card" onSubmit={changePassword}>
        <b>Changer mon mot de passe</b>
        <label>Nouveau mot de passe (8 caractères minimum)<input type="text" value={pw} onChange={e => setPw(e.target.value)} autoComplete="off" /></label>
        <button className="btn outline">Modifier le mot de passe</button>
      </form>
      <p><button className="btn outline" onClick={async () => { await db.auth.signOut(); window.location.href = '/'; }}>Se déconnecter</button></p>
    </div>
  );
}

function Referral({ r }) {
  const [copied, setCopied] = useState(false);
  const pct = r.next ? Math.min(100, Math.round((r.validated / (r.validated + r.next.remaining)) * 100)) : 100;
  return (
    <div className="form-card ref-box" id="parrainage">
      <b>Mon parrainage : devenez ambassadeur</b>
      <p>Partagez votre code. Pour chaque personne inscrite grâce à vous et dont le profil est validé, vous gagnez <b>{money(String(r.bonusSignup))}</b>, puis <b>{money(String(r.bonusActive))}</b> de plus quand elle obtient sa première mise en relation avec un employeur. Les meilleurs ambassadeurs passent en priorité dans les listes.</p>
      <div className="ref-code">{r.code}</div>
      <div className="ref-actions">
        <a className="btn" target="_blank" rel="noopener" href={`https://wa.me/?text=${encodeURIComponent(r.share)}`}>Partager sur WhatsApp</a>
        <button type="button" className="btn outline" onClick={() => { navigator.clipboard?.writeText(r.link); setCopied(true); }}>{copied ? 'Lien copié ✓' : 'Copier mon lien'}</button>
      </div>
      <div className="ref-grid">
        <div><b>{r.validated}</b><span>filleul(s) validé(s)</span></div>
        <div><b>{r.pending}</b><span>en attente de validation</span></div>
        <div><b>{r.active}</b><span>déjà mis en relation</span></div>
        <div className="money"><b>{money(String(r.due)) ?? '0 FCFA'}</b><span>à recevoir (versé par l’équipe)</span></div>
      </div>
      <p className="muted" style={{ margin: 0 }}>{r.tierName ? <>Niveau actuel : <b>{r.tierName}</b>. </> : null}{r.next ? <>Encore <b>{r.next.remaining}</b> filleul(s) validé(s) pour devenir <b>{r.next.name}</b>.</> : 'Vous avez atteint le niveau maximum. Merci !'}</p>
      <div className="ref-bar"><i style={{ width: pct + '%' }} /></div>
      <small className="muted">Palier Ambassadeur : {r.tiers[0]} filleuls · Argent (priorité dans les listes) : {r.tiers[1]} · Or (priorité maximale) : {r.tiers[2]}. <a href="/ambassadeur">Voir les détails</a></small>
    </div>
  );
}

const LAND_STATUS = {
  pending: ['En cours d’examen', 'L’équipe examine vos pièces justificatives.'],
  docs_ok: ['Pièces examinées', 'Il reste le paiement des frais de publication : l’équipe vous a écrit ou va le faire sur WhatsApp.'],
  published: ['Publiée', 'Votre annonce est visible sur le site.'],
  rejected: ['Refusée', 'Contactez l’équipe Agrojobers sur WhatsApp pour connaître la raison.'],
  sold: ['Vendu', 'Votre terrain est marqué comme vendu et n’est plus affiché.'],
};

function Lands({ lands, post, setData, setState, state, compress }) {
  const run = async (fd, ok) => {
    try { setData(await post(fd)); setState({ busy: false, msg: ok || '', err: false }); } catch (error) { setState({ busy: false, msg: error.message, err: true }); }
  };
  const act = (action, id, ask, extra = {}) => {
    if (ask && !confirm(ask)) return;
    const fd = new FormData(); fd.set('action', action); fd.set('land_id', id);
    Object.entries(extra).forEach(([k, v]) => fd.set(k, v));
    return run(fd);
  };
  const update = (e, id) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget); fd.set('action', 'land_update'); fd.set('land_id', id);
    return run(fd, 'Annonce mise à jour ✓');
  };
  const addPhoto = async (e, id) => {
    e.preventDefault();
    const form = e.currentTarget;
    const fd = new FormData(form);
    const img = await compress(fd.get('photo'), 1000);
    if (!img) return setState({ busy: false, msg: 'Choisissez une image.', err: true });
    fd.set('photo', img, img.type === 'image/webp' ? 'p.webp' : 'p.jpg'); fd.set('action', 'land_photo_add'); fd.set('land_id', id);
    await run(fd, 'Photo ajoutée ✓'); form.reset();
  };
  return (
    <div className="form-card" id="terrains">
      <b>Mes annonces de terrains</b>
      {lands.length === 0 && <p className="muted">Vous n’avez pas encore publié de terrain.</p>}
      {lands.map(l => {
        const [label, hint] = LAND_STATUS[l.status] ?? LAND_STATUS.pending;
        const editable = ['pending', 'docs_ok', 'published'].includes(l.status);
        const expired = l.status === 'published' && l.expires_at && new Date(l.expires_at) <= new Date();
        return (
          <div className="land-mine" key={l.id}>
            <div className="offer-row">
              <div><b>{l.title}</b><small>{[l.kind === 'agricole' ? 'Terrain agricole' : 'Terrain d’habitation', l.city || l.region, l.price_xaf ? money(String(l.price_xaf)) : null].filter(Boolean).join(' · ')}{l.status === 'published' && l.expires_at ? ` · en ligne jusqu’au ${new Date(l.expires_at).toLocaleDateString('fr-FR')}` : ''}</small></div>
              <em className={l.status === 'published' && !expired ? 'approved' : l.status === 'rejected' || expired ? 'rejected' : 'pending'}>{expired ? 'Expirée' : label}</em>
            </div>
            <p className="muted" style={{ margin: '4px 0 8px' }}>{expired ? 'Votre annonce a expiré. Contactez l’équipe pour la renouveler.' : hint}</p>
            <div className="offer-act">
              {l.status === 'published' && <button type="button" className="btn outline sm" onClick={() => act('land_sold', l.id, 'Terrain vendu ? L’annonce sera retirée du site.')}>Marquer comme vendu</button>}
              <button type="button" className="btn outline sm" onClick={() => act('land_delete', l.id, 'Supprimer définitivement cette annonce et ses photos ? Les frais de publication éventuellement payés ne sont pas remboursés.')}>Supprimer</button>
            </div>
            {editable && (
              <details className="land-edit">
                <summary>Modifier l’annonce</summary>
                <form onSubmit={e => update(e, l.id)} className="cform">
                  <label>Titre<input name="title" defaultValue={l.title} required maxLength="160" /></label>
                  <label>Prix demandé (FCFA)<input name="price" inputMode="numeric" defaultValue={l.price_xaf ?? ''} /></label>
                  <label className="check"><input type="checkbox" name="negotiable" defaultChecked={l.negotiable} /> Prix négociable</label>
                  <label>Ville<input name="city" defaultValue={l.city ?? ''} /></label>
                  <label>Quartier ou lieu-dit<input name="locality" defaultValue={l.locality ?? ''} /></label>
                  <label>Description<textarea name="description" rows="5" maxLength="3000" defaultValue={l.description ?? ''} /></label>
                  <button className="btn" disabled={state.busy}>Enregistrer</button>
                  <small className="muted">La superficie, la région et les pièces justificatives ne se modifient pas ici : écrivez à l’équipe Agrojobers si elles doivent changer.</small>
                </form>
                <div className="doc-grid">
                  {l.photos.map(ph => ph.url && (
                    <div className="doc" key={ph.id}><img src={ph.url} alt="" />
                      <button type="button" className="btn outline sm" onClick={() => act('land_photo_delete', l.id, 'Supprimer cette photo ?', { file_id: ph.id })}>Supprimer</button></div>
                  ))}
                </div>
                {l.photos.length < 4 && (
                  <form onSubmit={e => addPhoto(e, l.id)} className="cform">
                    <label>Ajouter une photo ({l.photos.length}/4)<input name="photo" type="file" accept="image/*" required /></label>
                    <button className="btn outline">Ajouter</button>
                  </form>
                )}
              </details>
            )}
          </div>
        );
      })}
      {state.msg && <div className={`msg ${state.err ? 'err' : ''}`}>{state.msg}</div>}
      <p><a className="btn" href="/terrains/vendre">Publier un nouveau terrain</a></p>
    </div>
  );
}
