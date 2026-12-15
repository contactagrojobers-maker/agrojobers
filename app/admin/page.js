'use client';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { createClient } from '@supabase/supabase-js';
import { sign } from '../../lib/whatsapp.js';
import { money } from '../../lib/format.js';
import Ambassadeurs from './Ambassadeurs.js';
import Land from './Land.js';

const TABLES = {
  employers: 'Employeurs', professionals: 'Professionnels', providers: 'Prestataires', job_offers: 'Offres d’emploi', land_listings: 'Terrains', member_documents: 'Diplômes et réalisations', reviews: 'Avis', contact_requests: 'Demandes de contact' };
const WAITING = {
  employers: 'pending', professionals: 'pending', providers: 'pending', job_offers: 'pending', land_listings: 'pending', member_documents: 'pending', reviews: 'pending', contact_requests: 'new' };
const HIDDEN = ['id', 'user_id', 'name', 'created_at', 'updated_at', 'photo_path', 'logo_path', 'full_name', 'company_name', 'title', 'requester_name', 'status', 'is_demo', 'target_id', 'closed_at', 'owner_id', 'file_path'];

const digits = v => String(v ?? '').replace(/\D/g, '');
const SITE = 'https://agrojobers.vercel.app';

export default function Admin() {
  // La session admin vit dans sessionStorage : elle disparaît à la fermeture de l'onglet ou du navigateur.
  const db = useMemo(() => createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    { auth: { storage: typeof window === 'undefined' ? undefined : window.sessionStorage, storageKey: 'agrojobers-admin' } }), []);
  const [session, setSession] = useState(null);
  const [table, setTable] = useState('stats');
  const [rows, setRows] = useState([]);
  const [counts, setCounts] = useState({});
  const [msg, setMsg] = useState('');
  const [thumbs, setThumbs] = useState({});
  const [stats, setStats] = useState(null);
  const [days, setDays] = useState(30);
  const [names, setNames] = useState({});

  // Une session n'ouvre l'espace admin que si le compte figure dans la table des administrateurs.
  const accept = useCallback(async s => {
    if (!s) return setSession(null);
    const { data: ok } = await db.rpc('is_admin');
    if (ok === true) { setMsg(''); return setSession(s); }
    await db.auth.signOut();
    setSession(null);
    setMsg('Ce compte n’est pas administrateur.');
  }, [db]);
  useEffect(() => { db.auth.getSession().then(({ data }) => accept(data.session)); }, [db, accept]);

  const load = useCallback(async () => {
    setMsg('');
    const next = {};
    for (const t of Object.keys(TABLES)) {
      const { count } = await db.from(t).select('*', { count: 'exact', head: true }).eq('status', WAITING[t]);
      next[t] = count ?? 0;
    }
    setCounts(next);
    if (table === 'stats') {
      const [daily, totals, top, rev, revAll] = await Promise.all([
        db.rpc('admin_stats', { days }), db.rpc('admin_visit_totals', { days }), db.rpc('admin_top_pages', { days }),
        db.rpc('admin_revenue', { days }), db.rpc('admin_revenue_total')]);
      const error = daily.error || totals.error || top.error;
      if (error) return setMsg('Statistiques indisponibles : ' + error.message + ' (le SQL 0007 a-t-il été exécuté ?)');
      const revenue = Object.fromEntries((rev.data ?? []).map(r => [r.day, r]));
      // Nombre d'inscrits à ce jour, par type (hors exemples)
      const members = {};
      await Promise.all(['professionals', 'providers', 'employers', 'job_offers', 'land_listings'].map(async t => {
        const real = t !== 'employers' && t !== 'land_listings';
        const q = status => { let x = db.from(t).select('*', { count: 'exact', head: true }); if (real) x = x.eq('is_demo', false); return status ? x.eq('status', status) : x; };
        const [all, ok, wait] = await Promise.all([q(), q(t === 'land_listings' ? 'published' : 'approved'), q('pending')]);
        const demo = real ? await db.from(t).select('*', { count: 'exact', head: true }).eq('is_demo', true) : { count: 0 };
        members[t] = { total: all.count ?? 0, ok: ok.count ?? 0, wait: wait.count ?? 0, demo: demo.count ?? 0 };
      }));
      const [refTot, landPaid] = await Promise.all([db.rpc('admin_referral_totals'), db.from('land_listings').select('fee_xaf').not('paid_at', 'is', null)]);
      const landRevenue = (landPaid.data ?? []).reduce((n, r) => n + (r.fee_xaf || 0), 0);
      return setStats({ members, ref: refTot.error ? null : (refTot.data ?? [])[0] ?? null, landRevenue, daily: daily.data ?? [], totals: (totals.data ?? [])[0] ?? { unique_visitors: 0, views: 0 }, top: top.data ?? [],
        revenue, revenueTotal: (revAll.data ?? [])[0] ?? { amount: 0, paid: 0 }, revenueOk: !rev.error && !revAll.error });
    }
    if (table === 'ambassadors' || table === 'land_listings') return;
    const { data, error } = await db.from(table).select('*').order('created_at', { ascending: false }).limit(200);
    if (error) return setMsg('Accès refusé ou erreur : ' + error.message);
    const sorted = (data ?? []).sort((a, b) => Number(b.status === WAITING[table]) - Number(a.status === WAITING[table]));
    setRows(sorted);
    const paths = sorted.map(r => r.photo_path || r.logo_path || r.file_path).filter(Boolean);
    if (paths.length) {
      const { data: urls } = await db.storage.from('media').createSignedUrls(paths, 600);
      setThumbs(Object.fromEntries((urls ?? []).map(u => [u.path, u.signedUrl])));
    } else setThumbs({});
    if ((table === 'reviews' || table === 'member_documents') && sorted.length) {
      const map = {};
      for (const [kind, t, col] of [['professional', 'professionals', 'full_name'], ['provider', 'providers', 'company_name'], ['employer', 'employers', 'name']]) {
        const ids = sorted.filter(r => (r.target_kind || r.owner_kind) === kind).map(r => r.target_id || r.owner_id);
        if (!ids.length) continue;
        const { data: found } = await db.from(t).select(`id, ${col}`).in('id', ids);
        for (const x of found ?? []) map[x.id] = x[col];
      }
      setNames(map);
    }
  }, [db, table, days]);
  useEffect(() => { if (session) load(); }, [session, load]);

  async function login(e) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const { data, error } = await db.auth.signInWithPassword({ email: f.get('email'), password: f.get('password') });
    if (error) setMsg('E-mail ou mot de passe incorrect.'); else await accept(data.session);
  }
  const [reset, setReset] = useState(null);
  const resetPassword = async r => {
    if (!confirm('Générer un nouveau mot de passe pour ce membre ? L’ancien ne fonctionnera plus.')) return;
    const res = await fetch('/api/admin/reset-password', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` }, body: JSON.stringify({ table, id: r.id }) });
    let json = null; try { json = await res.json(); } catch { /* réponse non JSON */ }
    if (!json?.ok) return setMsg(json?.message || 'Réinitialisation impossible.');
    setMsg(''); setReset(json);
  };
  const savePayment = async (r, raw) => {
    const amount = Math.round(Number(raw));
    const patch = amount > 0 ? { fee_xaf: amount, paid_at: r.paid_at ?? new Date().toISOString(), status: 'done' } : { fee_xaf: null, paid_at: null };
    const { error } = await db.from('contact_requests').update(patch).eq('id', r.id);
    error ? setMsg(error.message) : load();
  };
  const toggleTrusted = async r => { const { error } = await db.from('employers').update({ trusted: !r.trusted }).eq('id', r.id); error ? setMsg(error.message) : load(); };
  const setStatus = async (id, status) => { const { error } = await db.from(table).update({ status }).eq('id', id); error ? setMsg(error.message) : load(); };
  const remove = async id => { if (!confirm('Supprimer définitivement ?')) return; const { error } = await db.from(table).delete().eq('id', id); error ? setMsg(error.message) : load(); };
  const purgeDemo = async () => {
    if (!confirm('Supprimer tous les profils et offres d’exemple ?')) return;
    for (const t of ['professionals', 'providers', 'job_offers', 'land_listings']) await db.from(t).delete().eq('is_demo', true);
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
    const n = digits(r.whatsapp || r.phone || r.employer_phone || r.requester_phone || r.author_phone);
    if (!n) return null;
    const name = r.full_name || r.company_name || r.name || r.requester_name || r.employer_name || r.author_name || '';
    const text = table === 'job_offers' ? `Bonjour ${name}, votre offre « ${r.title} » est maintenant publiée sur Agrojobers (${SITE}).`
      : table === 'employers' ? `Bonjour ${name}, votre compte employeur Agrojobers est actif. Connectez-vous sur ${SITE}/connexion pour publier et gérer vos offres.`
      : table === 'reviews' ? `Bonjour ${name}, c’est l’équipe Agrojobers : nous vérifions l’avis que vous avez laissé. Pouvez-vous confirmer que c’est bien vous ?`
      : isRequest ? `Bonjour ${name}, c’est l’équipe Agrojobers au sujet de votre demande de contact.`
      : `Bonjour ${name}, votre profil est validé sur Agrojobers et visible par les employeurs (${SITE}). Connectez-vous sur ${SITE}/connexion avec votre numéro de téléphone et le mot de passe choisi à l’inscription pour modifier votre profil et votre photo.`;
    return `https://wa.me/${n}?text=${encodeURIComponent(sign(text))}`;
  };
  return (
    <div className="adm">
      <aside className="adm-side">
        <a className="logo" href="/" aria-label="Agrojobers" />
        <p>ESPACE ADMINISTRATEUR</p>
        <button className={table === 'stats' ? 'on' : ''} onClick={() => setTable('stats')}>Statistiques</button>
        <button className={table === 'ambassadors' ? 'on' : ''} onClick={() => setTable('ambassadors')}>Ambassadeurs</button>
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
        <h1>{table === 'stats' ? 'Statistiques' : table === 'ambassadors' ? 'Ambassadeurs' : TABLES[table]}</h1>
        {msg && <div className="msg err">{msg}</div>}
        {reset && (
          <div className="reset-box">
            <b>Nouveau mot de passe de {reset.name}</b>
            <p>Identifiant : <code>{reset.login}</code> · Mot de passe : <code>{reset.password}</code></p>
            <a className="adm-btn wa" target="_blank" rel="noopener" href={`https://wa.me/${digits(reset.whatsapp)}?text=${encodeURIComponent(sign(`Bonjour ${reset.name}, voici vos nouveaux accès Agrojobers. Identifiant : ${reset.login}. Mot de passe : ${reset.password}. Connectez-vous sur ${SITE}/connexion puis changez ce mot de passe dans « Mon espace ».`))}`}>Envoyer par WhatsApp</a>
            <button className="adm-btn alt" onClick={() => setReset(null)}>Fermer</button>
            <small>Ce mot de passe n’est affiché qu’une fois.</small>
          </div>
        )}
        {table === 'ambassadors' && <Ambassadeurs db={db} setMsg={setMsg} />}
        {table === 'land_listings' && <Land db={db} setMsg={setMsg} />}
        {table === 'stats' && <Stats stats={stats} counts={counts} days={days} setDays={setDays} go={setTable} />}
        {!['stats', 'ambassadors', 'land_listings'].includes(table) && !rows.length && !msg && <p className="muted">Rien à afficher pour le moment.</p>}
        {!['stats', 'ambassadors', 'land_listings'].includes(table) && rows.map(r => (
          <div className="adm-row" key={r.id}>
            <div className="top-line">{thumbs[r.photo_path || r.logo_path || r.file_path] && <a href={thumbs[r.photo_path || r.logo_path || r.file_path]} target="_blank" rel="noopener" title="Ouvrir en grand"><img className="adm-thumb" src={thumbs[r.photo_path || r.logo_path || r.file_path]} alt="" /></a>}<b>{table === 'member_documents' ? `${r.kind === 'diploma' ? '🎓 Diplôme' : '📷 Réalisation'} — ${r.title} (${names[r.owner_id] ?? 'profil supprimé'})` : table === 'reviews' ? `★ ${r.rating} — ${names[r.target_id] ?? 'profil supprimé'}` : (r.full_name || r.company_name || r.name || r.title || r.requester_name)}</b><em className={r.status}>{r.status}</em>{r.is_demo && <em>exemple</em>}</div>
            {Object.entries(r).filter(([k, v]) => v !== null && v !== '' && !HIDDEN.includes(k)).map(([k, v]) => <small key={k}><b>{k}</b> : {Array.isArray(v) ? v.join(', ') : String(v)}</small>)}
            {isRequest && (
              <form className="pay" onSubmit={e => { e.preventDefault(); savePayment(r, new FormData(e.currentTarget).get('amount')); }}>
                <input name="amount" type="number" min="0" step="500" placeholder="Montant encaissé (FCFA)" defaultValue={r.fee_xaf ?? ''} />
                <button className="adm-btn">{r.paid_at ? 'Modifier le paiement' : 'Enregistrer le paiement'}</button>
                {r.paid_at && <small>Encaissé : {money(r.fee_xaf)} le {new Date(r.paid_at).toLocaleDateString('fr-FR')}</small>}
              </form>
            )}
            <div className="act">
              {table === 'employers'
                ? <button className="adm-btn" onClick={() => toggleTrusted(r)}>{r.trusted ? 'Retirer la confiance' : 'Marquer de confiance'}</button>
                : isRequest
                ? <>
                    {r.status === 'new' && <button className="adm-btn" onClick={() => setStatus(r.id, 'in_progress')}>En cours</button>}
                    {(r.status === 'new' || r.status === 'in_progress') && <button className="adm-btn" onClick={() => setStatus(r.id, 'done')}>Terminé</button>}
                    {(r.status === 'done' || r.status === 'cancelled') && <button className="adm-btn alt" onClick={() => setStatus(r.id, 'new')}>Rouvrir</button>}
                  </>
                : <>
                    {r.status !== 'approved' && <button className="adm-btn" onClick={() => setStatus(r.id, 'approved')}>Valider</button>}
                    {r.status === 'pending' && <button className="adm-btn alt" onClick={() => setStatus(r.id, 'rejected')}>Refuser</button>}
                    {r.status === 'approved' && <button className="adm-btn alt" onClick={() => setStatus(r.id, 'rejected')}>Dépublier</button>}
                  </>}
              {(r.status === 'approved' || isRequest || table === 'reviews') && notifyLink(r) && <a className="adm-btn wa" href={notifyLink(r)} target="_blank" rel="noopener">Prévenir par WhatsApp</a>}
              {['employers', 'professionals', 'providers'].includes(table) && r.user_id && <button className="adm-btn alt" onClick={() => resetPassword(r)}>Nouveau mot de passe</button>}
              <button className="adm-btn alt" onClick={() => remove(r.id)}>Supprimer</button>
            </div>
          </div>
        ))}
      </main>
    </div>
  );
}

const fmt = d => new Date(d + 'T12:00:00').toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' });

function Stats({ stats, counts, days, setDays, go }) {
  const todo = Object.entries(TABLES).filter(([k]) => counts[k] > 0);
  const max = Math.max(1, ...(stats?.daily ?? []).map(d => Number(d.visitors)));
  const sum = k => (stats?.daily ?? []).reduce((n, d) => n + Number(d[k]), 0);
  return (
    <>
      <div className="stat-todo">
        <b>À traiter</b>
        {todo.length === 0 ? <span>Rien en attente 👍</span> : todo.map(([k, v]) => <button key={k} className="adm-btn" onClick={() => go(k)}>{counts[k]} · {v}</button>)}
      </div>
      {stats?.members && (
        <>
          <h3>Inscrits à ce jour</h3>
          <div className="stat-cards">
            {[['professionals', 'professionnels', 'professionals'], ['providers', 'prestataires (entreprises)', 'providers'], ['employers', 'employeurs', 'employers'], ['job_offers', 'offres et tâches', 'job_offers'], ['land_listings', 'annonces de terrains', 'land_listings']].map(([k, label, tab]) => (
              <div key={k} role="button" style={{ cursor: 'pointer' }} onClick={() => go(tab)}>
                <b>{stats.members[k].total}</b><span>{label}</span>
                <small style={{ display: 'block', marginTop: 6, color: '#436f3c' }}>{stats.members[k].ok} {k === 'land_listings' ? 'publiée(s)' : 'validé(s)'} · {stats.members[k].wait} en attente{stats.members[k].demo > 0 ? ` · ${stats.members[k].demo} exemple(s)` : ''}</small>
              </div>
            ))}
            {stats.ref && <div role="button" style={{ cursor: 'pointer' }} onClick={() => go('ambassadors')}><b>{stats.ref.ambassadors}</b><span>ambassadeurs actifs</span><small style={{ display: 'block', marginTop: 6, color: '#436f3c' }}>{stats.ref.validated} filleul(s) validé(s) · {stats.ref.pending} en attente</small></div>}
            {stats.landRevenue > 0 && <div className="money"><b>{money(String(stats.landRevenue))}</b><span>frais de publication des terrains encaissés</span></div>}
          </div>
        </>
      )}
      <div className="stat-period">
        {[7, 30, 90].map(n => <button key={n} className={`adm-btn ${days === n ? '' : 'alt'}`} onClick={() => setDays(n)}>{n} jours</button>)}
      </div>
      {!stats ? <p className="muted">Chargement…</p> : (
        <>
          <div className="stat-cards">
            <div><b>{stats.totals.unique_visitors}</b><span>visiteurs uniques</span></div>
            <div><b>{stats.totals.views}</b><span>pages vues (1 par visiteur et par page, par jour)</span></div>
            <div><b>{sum('professionals') + sum('providers')}</b><span>inscriptions de profils</span></div>
            <div><b>{sum('employers')}</b><span>employeurs</span></div>
            <div><b>{sum('offers')}</b><span>offres déposées</span></div>
            <div><b>{sum('contacts')}</b><span>demandes de contact</span></div>
            {stats.revenueOk && <div className="money"><b>{money(Object.values(stats.revenue).reduce((n, r) => n + Number(r.amount), 0)) ?? '0 FCFA'}</b><span>chiffre d’affaires sur la période ({Object.values(stats.revenue).reduce((n, r) => n + Number(r.paid), 0)} mise(s) en relation payée(s))</span></div>}
            {stats.revenueOk && <div className="money"><b>{money(stats.revenueTotal.amount) ?? '0 FCFA'}</b><span>chiffre d’affaires total ({stats.revenueTotal.paid} paiement(s))</span></div>}
          </div>
          <p className="muted">Un visiteur qui revient le même jour n’est compté qu’une fois ; le total des visiteurs uniques ci-dessus ne compte aussi qu’une fois une même personne sur toute la période.</p>
          <div className="stat-chart" aria-label="Visiteurs uniques par jour">
            {[...stats.daily].reverse().map(d => (
              <div key={d.day} title={`${fmt(d.day)} : ${d.visitors} visiteur(s)`}><i style={{ height: `${(Number(d.visitors) / max) * 100}%` }} /></div>
            ))}
          </div>
          <div className="stat-scroll">
            <table className="stat-table">
              <thead><tr><th>Jour</th><th>Visiteurs</th><th>Pages vues</th><th>Profils</th><th>Prestataires</th><th>Employeurs</th><th>Offres</th><th>Contacts</th><th>Avis</th>{stats.revenueOk && <th>Encaissé</th>}</tr></thead>
              <tbody>{stats.daily.map(d => (
                <tr key={d.day}><td>{fmt(d.day)}</td><td>{d.visitors}</td><td>{d.views}</td><td>{d.professionals}</td><td>{d.providers}</td><td>{d.employers}</td><td>{d.offers}</td><td>{d.contacts}</td><td>{d.reviews}</td>{stats.revenueOk && <td>{Number(stats.revenue[d.day]?.amount) > 0 ? money(stats.revenue[d.day].amount) : '–'}</td>}</tr>
              ))}</tbody>
            </table>
          </div>
          <h3 style={{ marginTop: 24 }}>Pages les plus visitées</h3>
          <table className="stat-table">
            <thead><tr><th>Page</th><th>Visiteurs</th></tr></thead>
            <tbody>{stats.top.map(t => <tr key={t.path}><td>{t.path}</td><td>{t.visitors}</td></tr>)}</tbody>
          </table>
        </>
      )}
    </>
  );
}
