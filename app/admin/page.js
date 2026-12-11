'use client';
import { useEffect, useMemo, useState } from 'react';
import { createClient } from '@supabase/supabase-js';

const TABLES = { professionals: 'Professionnels', providers: 'Prestataires', job_offers: 'Offres', contact_requests: 'Demandes de contact' };
const HIDDEN = ['id', 'created_at', 'updated_at', 'photo_path', 'logo_path'];

export default function Admin() {
  const db = useMemo(() => createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY), []);
  const [session, setSession] = useState(null);
  const [table, setTable] = useState('professionals');
  const [rows, setRows] = useState([]);
  const [msg, setMsg] = useState('');

  useEffect(() => { db.auth.getSession().then(({ data }) => setSession(data.session)); }, [db]);
  const load = async () => {
    const { data, error } = await db.from(table).select('*').order('created_at', { ascending: false }).limit(200);
    if (error) return setMsg('Accès refusé ou erreur : ' + error.message);
    setMsg(''); setRows((data ?? []).sort((a, b) => (a.status === 'pending' || a.status === 'new' ? -1 : 0) - (b.status === 'pending' || b.status === 'new' ? -1 : 0)));
  };
  useEffect(() => { if (session) load(); }, [session, table]);

  async function login(e) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const { data, error } = await db.auth.signInWithPassword({ email: f.get('email'), password: f.get('password') });
    error ? setMsg('Identifiants incorrects.') : setSession(data.session);
  }
  const setStatus = async (id, status) => { const { error } = await db.from(table).update({ status }).eq('id', id); error ? setMsg(error.message) : load(); };
  const remove = async id => { if (!confirm('Supprimer définitivement ?')) return; const { error } = await db.from(table).delete().eq('id', id); error ? setMsg(error.message) : load(); };
  const purgeDemo = async () => {
    if (!confirm('Supprimer tous les profils et offres d’exemple ?')) return;
    for (const t of ['professionals', 'providers', 'job_offers']) await db.from(t).delete().eq('is_demo', true);
    load();
  };

  if (!session) return (
    <form onSubmit={login}><h1>Administration</h1>
      <label>E-mail<input name="email" type="email" required /></label>
      <label>Mot de passe<input name="password" type="password" required /></label>
      <button className="btn">Se connecter</button>{msg && <div className="msg err">{msg}</div>}</form>
  );

  const isRequest = table === 'contact_requests';
  return (
    <>
      <h1>Administration</h1>
      <div className="tabs">{Object.entries(TABLES).map(([k, v]) => <button key={k} className={`btn sm ${k === table ? '' : 'alt'}`} onClick={() => setTable(k)}>{v}</button>)}
        <button className="btn sm alt" onClick={purgeDemo}>Supprimer les exemples</button>
        <button className="btn sm alt" onClick={() => db.auth.signOut().then(() => setSession(null))}>Déconnexion</button></div>
      {msg && <div className="msg err">{msg}</div>}
      {rows.map(r => (
        <div className="row" key={r.id}>
          <b>{r.full_name || r.company_name || r.title || r.requester_name}</b> {r.is_demo && '(exemple)'} · <em>{r.status}</em>
          {Object.entries(r).filter(([k, v]) => v !== null && v !== '' && !HIDDEN.includes(k) && !['full_name', 'company_name', 'title', 'status', 'is_demo'].includes(k))
            .map(([k, v]) => <small key={k}><b>{k}</b> : {Array.isArray(v) ? v.join(', ') : String(v)}</small>)}
          <div className="act">
            {isRequest
              ? <><button className="btn sm" onClick={() => setStatus(r.id, 'in_progress')}>En cours</button><button className="btn sm" onClick={() => setStatus(r.id, 'done')}>Terminé</button></>
              : <><button className="btn sm" onClick={() => setStatus(r.id, 'approved')}>Valider</button><button className="btn sm alt" onClick={() => setStatus(r.id, 'rejected')}>Refuser</button></>}
            <button className="btn sm alt" onClick={() => remove(r.id)}>Supprimer</button>
          </div>
        </div>
      ))}
    </>
  );
}
