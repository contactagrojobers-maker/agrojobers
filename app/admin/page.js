'use client';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { createClient } from '@supabase/supabase-js';

const TABLES = {
  employers: 'Employeurs', professionals: 'Professionnels', providers: 'Prestataires', job_offers: 'Offres d’emploi', contact_requests: 'Demandes de contact' };
const WAITING = {
  employers: 'pending', professionals: 'pending', providers: 'pending', job_offers: 'pending', contact_requests: 'new' };
const HIDDEN = ['id', 'user_id', 'name', 'created_at', 'updated_at', 'photo_path', 'logo_path', 'full_name', 'company_name', 'title', 'requester_name', 'status', 'is_demo'];

const digits = v => String(v ?? '').replace(/\D/g, '');
const SITE = 'https://agrojobers.vercel.app';

export default function Admin() {
  const db = useMemo(() => createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY), []);
  const [session, setSession] = useState(null);
  const [table, setTable] = useState('professionals');
  const [rows, setRows] = useState([]);
  const [counts, setCounts] = useState({});
  const [msg, setMsg] = useState('');
  const [thumbs, setThumbs] = useState({});

  useEffect(() => { db.auth.getSession().then(({ data }) => setSession(data.session)); }, [db]);

  const load = useCallback(async () => {
    const { data, error } = await db.from(table).select('*').order('created_at', { ascending: false }).limit(200);
    if (error) return setMsg('Accès refusé ou erreur : ' + error.message);
    setMsg('');
    const sorted = (data ?? []).sort((a, b) => Number(b.status === WAITING[table]) - Number(a.status === WAITING[table]));
    setRows(sorted);
    const paths = sorted.map(r => r.photo_path || r.logo_path).filter(Boolean);
    if (paths.length) {
      const { data: urls } = await db.storage.from('media').createSignedUrls(paths, 600);
      setThumbs(Object.fromEntries((urls ?? []).map(u => [u.path, u.signedUrl])));
    } else setThumbs({});
    const next = {};
    for (const t of Object.keys(TABLES)) {
      const { count } = await db.from(t).select('*', { count: 'exact', head: true }).eq('status', WAITING[t]);
      next[t] = count ?? 0;
    }
    setCounts(next);
  }, [db, table]);
  useEffect(() => { if (session) load(); }, [session, load]);

  async function login(e) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const { data, error } = await db.auth.signInWithPassword({ email: f.get('email'), password: f.get('password') });
    error ? setMsg('E-mail ou mot de passe incorrect.') : (setMsg(''), setSession(data.session));
  }
  const toggleTrusted = async r => { const { error } = await db.from('employers').update({ trusted: !r.trusted }).eq('id', r.id); error ? setMsg(error.message) : load(); };
  const setStatus = async (id, status) => { const { error } = await db.from(table).update({ status }).eq('id', id); error ? setMsg(error.message) : load(); };
  const remove = async id => { if (!confirm('Supprimer définitivement ?')) return; const { error } = await db.from(table).delete().eq('id', id); error ? setMsg(error.message) : load(); };
  const purgeDemo = async () => {
    if (!confirm('Supprimer tous les profils et offres d’exemple ?')) return;
    for (const t of ['professionals', 'providers', 'job_offers']) await db.from(t).delete().eq('is_demo', true);
    load();
  };

  if (!session) return (
    <form className="adm-login" onSubmit={login}>
      <a className="logo" href="/" aria-label="Agrojobers" />
      <p className="kicker">ESPACE ADMINISTRATEUR</p>
      <label>E-mail<input name="email" type="email" required /></label>
      <label>Mot de passe<input name="password" type="password" required /></label>
      <button className="btn" style={{ marginTop: 18 }}>Se connecter</button>
      {msg && <div className="msg err">{msg}</div>}
    </form>
  );

  const isRequest = table === 'contact_requests';
  // Lien WhatsApp pour prévenir la personne concernée (profil validé, offre publiée, demande traitée).
  const notifyLink = r => {
    const n = digits(r.whatsapp || r.phone || r.employer_phone || r.requester_phone);
    if (!n) return null;
    const name = r.full_name || r.company_name || r.name || r.requester_name || r.employer_name || '';
    const text = table === 'job_offers' ? `Bonjour ${name}, votre offre « ${r.title} » est maintenant publiée sur Agrojobers (${SITE}).`
      : table === 'employers' ? `Bonjour ${name}, votre compte employeur Agrojobers est actif. Connectez-vous sur ${SITE}/connexion pour publier et gérer vos offres.`
      : isRequest ? `Bonjour ${name}, c’est l’équipe Agrojobers au sujet de votre demande de contact.`
      : `Bonjour ${name}, votre profil est validé sur Agrojobers et visible par les employeurs (${SITE}). Connectez-vous sur ${SITE}/connexion avec votre numéro de téléphone et le mot de passe choisi à l’inscription pour modifier votre profil et votre photo.`;
    return `https://wa.me/${n}?text=${encodeURIComponent(text)}`;
  };
  return (
    <div className="adm">
      <aside className="adm-side">
        <a className="logo" href="/" aria-label="Agrojobers" />
        <p>ESPACE ADMINISTRATEUR</p>
        {Object.entries(TABLES).map(([k, v]) => (
          <button key={k} className={k === table ? 'on' : ''} onClick={() => setTable(k)}>{v}{counts[k] > 0 && <b>{counts[k]}</b>}</button>
        ))}
        <div className="bottom">
          <button onClick={purgeDemo}>Supprimer les exemples</button>
          <button onClick={() => window.open('/', '_blank')}>↗ Voir le site public</button>
          <button onClick={() => db.auth.signOut().then(() => setSession(null))}>⇥ Déconnexion</button>
        </div>
      </aside>
      <main className="adm-main">
        <p className="kicker">CENTRE DE VALIDATION</p>
        <h1>{TABLES[table]}</h1>
        {msg && <div className="msg err">{msg}</div>}
        {!rows.length && !msg && <p className="muted">Rien à afficher pour le moment.</p>}
        {rows.map(r => (
          <div className="adm-row" key={r.id}>
            <div className="top-line">{thumbs[r.photo_path || r.logo_path] && <img className="adm-thumb" src={thumbs[r.photo_path || r.logo_path]} alt="" />}<b>{r.full_name || r.company_name || r.name || r.title || r.requester_name}</b><em className={r.status}>{r.status}</em>{r.is_demo && <em>exemple</em>}</div>
            {Object.entries(r).filter(([k, v]) => v !== null && v !== '' && !HIDDEN.includes(k)).map(([k, v]) => <small key={k}><b>{k}</b> : {Array.isArray(v) ? v.join(', ') : String(v)}</small>)}
            <div className="act">
              {table === 'employers'
                ? <button className="adm-btn" onClick={() => toggleTrusted(r)}>{r.trusted ? 'Retirer la confiance' : 'Marquer de confiance'}</button>
                : isRequest
                ? <><button className="adm-btn" onClick={() => setStatus(r.id, 'in_progress')}>En cours</button><button className="adm-btn" onClick={() => setStatus(r.id, 'done')}>Terminé</button></>
                : <><button className="adm-btn" onClick={() => setStatus(r.id, 'approved')}>Valider</button><button className="adm-btn alt" onClick={() => setStatus(r.id, 'rejected')}>Refuser</button></>}
              {(r.status === 'approved' || isRequest) && notifyLink(r) && <a className="adm-btn wa" href={notifyLink(r)} target="_blank" rel="noopener">Prévenir par WhatsApp</a>}
              <button className="adm-btn alt" onClick={() => remove(r.id)}>Supprimer</button>
            </div>
          </div>
        ))}
      </main>
    </div>
  );
}
