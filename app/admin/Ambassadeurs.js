'use client';
import { useCallback, useEffect, useState } from 'react';
import { sign } from '../../lib/whatsapp.js';
import { money } from '../../lib/format.js';

const SITE = 'https://agrojobers.vercel.app';
const digits = v => String(v ?? '').replace(/\D/g, '');
const KIND = { professional: 'Professionnel', provider: 'Prestataire', employer: 'Employeur' };
const TIER = ['', 'Ambassadeur', 'Argent', 'Or'];
const MEMBERS = [['professional', 'professionals', 'full_name'], ['provider', 'providers', 'company_name'], ['employer', 'employers', 'name']];

export default function Ambassadeurs({ db, setMsg }) {
  const [rows, setRows] = useState(null);
  const [totals, setTotals] = useState(null);
  const [settings, setSettings] = useState(null);
  const [members, setMembers] = useState([]);
  const [showSent, setShowSent] = useState(false);

  const load = useCallback(async () => {
    const [list, tot, set] = await Promise.all([db.rpc('admin_referrals'), db.rpc('admin_referral_totals'), db.from('app_settings').select('key, value')]);
    if (list.error || tot.error) return setMsg('Parrainage indisponible : ' + (list.error || tot.error).message + ' (le SQL 0010 a-t-il été exécuté ?)');
    setRows(list.data ?? []); setTotals((tot.data ?? [])[0] ?? null);
    setSettings(Object.fromEntries((set.data ?? []).map(r => [r.key, r.value])));
    const all = [];
    for (const [kind, table, nameCol] of MEMBERS) {
      const { data } = await db.from(table).select(`id, ${nameCol}, phone, whatsapp, referral_code, referral_sent_at, status`).not('referral_code', 'is', null);
      for (const m of data ?? []) all.push({ kind, table, id: m.id, name: m[nameCol], phone: m.phone, whatsapp: m.whatsapp, code: m.referral_code, sent: m.referral_sent_at, status: m.status ?? 'approved' });
    }
    setMembers(all);
  }, [db, setMsg]);
  useEffect(() => { load(); }, [load]);

  const bonus1 = Number(settings?.referral_bonus_signup ?? 300), bonus2 = Number(settings?.referral_bonus_active ?? 3000);
  const codeMessage = m => `Bonjour ${m.name}, c’est l’équipe Agrojobers. Bonne nouvelle : vous pouvez maintenant devenir ambassadeur Agrojobers et gagner de l’argent. Votre code personnel : ${m.code}. Partagez ce lien : ${SITE}/rejoindre?ref=${m.code}. Vous gagnez ${bonus1} FCFA pour chaque personne inscrite grâce à vous dont le profil est validé, plus ${bonus2} FCFA quand elle décroche sa première mise en relation avec un employeur. Plus vous parrainez, plus votre profil est mis en avant. Retrouvez votre code et vos parrainages dans « Mon espace » : ${SITE}/connexion`;
  const waLink = (m, text) => { const n = digits(m.whatsapp || m.phone); return n ? `https://wa.me/${n}?text=${encodeURIComponent(sign(text))}` : null; };
  const markSent = async m => { await db.from(m.table).update({ referral_sent_at: new Date().toISOString() }).eq('id', m.id); load(); };

  const pay = async r => {
    if (!confirm(`Confirmer que vous avez versé ${money(String(r.due_amount))} à ${r.name} ? Cela le marque comme payé.`)) return;
    const { error } = await db.rpc('admin_pay_referrer', { p_kind: r.referrer_kind, p_id: r.referrer_id });
    error ? setMsg(error.message) : load();
  };
  const saveSettings = async e => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const entries = ['referral_bonus_signup', 'referral_bonus_active', 'tier1', 'tier2', 'tier3', 'land_fee_xaf'].map(key => ({ key, value: String(Math.max(0, Math.round(Number(f.get(key)) || 0))) }));
    const { error } = await db.from('app_settings').upsert(entries);
    error ? setMsg(error.message) : (setMsg(''), load());
  };

  if (!rows) return <p className="muted">Chargement…</p>;
  const pending = members.filter(m => (showSent ? true : !m.sent) && m.status === 'approved');
  return (
    <>
      <div className="stat-cards">
        <div><b>{totals?.ambassadors ?? 0}</b><span>ambassadeurs actifs (au moins 1 filleul validé)</span></div>
        <div><b>{totals?.validated ?? 0}</b><span>filleuls validés</span></div>
        <div><b>{totals?.pending ?? 0}</b><span>filleuls en attente de validation</span></div>
        <div><b>{totals?.active ?? 0}</b><span>filleuls déjà mis en relation</span></div>
        <div className="money"><b>{money(String(totals?.due ?? 0))}</b><span>à verser aux ambassadeurs</span></div>
        <div className="money"><b>{money(String(totals?.paid ?? 0))}</b><span>déjà versé</span></div>
      </div>

      <h3 style={{ marginTop: 24 }}>Classement des ambassadeurs</h3>
      {rows.length === 0 && <p className="muted">Aucun parrainage pour le moment. Envoyez leur code aux membres ci-dessous pour lancer le programme.</p>}
      {rows.map(r => (
        <div className="adm-row" key={r.referrer_kind + r.referrer_id}>
          <div className="top-line"><b>{r.name}</b><em>{KIND[r.referrer_kind]}</em>{r.level > 0 && <em>{TIER[r.level]}</em>}<em className={r.referrer_status}>{r.referrer_status}</em></div>
          <small><b>Code</b> : {r.code} · <b>Téléphone</b> : {r.whatsapp || r.phone}</small>
          <small>{r.validated} validé(s) · {r.pending} en attente · {r.active} mis en relation · versé : {money(String(r.paid_amount))}</small>
          <div className="act">
            <b style={{ alignSelf: 'center' }}>À verser : {money(String(r.due_amount))}</b>
            {Number(r.due_amount) > 0 && <button className="adm-btn" onClick={() => pay(r)}>J’ai payé : marquer comme versé</button>}
            {Number(r.due_amount) > 0 && waLink(r, `Bonjour ${r.name}, c’est l’équipe Agrojobers. Vos gains de parrainage (${money(String(r.due_amount))}) vont vous être versés par Mobile Money. Merci pour votre aide !`) && <a className="adm-btn wa" target="_blank" rel="noopener" href={waLink(r, `Bonjour ${r.name}, c’est l’équipe Agrojobers. Vos gains de parrainage (${money(String(r.due_amount))}) vont vous être versés par Mobile Money. Merci pour votre aide !`)}>Prévenir par WhatsApp</a>}
          </div>
        </div>
      ))}

      <h3 style={{ marginTop: 28 }}>Envoyer leur code aux membres</h3>
      <p className="muted">Chaque membre a un code. Le bouton ouvre WhatsApp avec le message prêt ; la ligne passe en « envoyé » une fois cliquée.</p>
      <label className="check"><input type="checkbox" checked={showSent} onChange={e => setShowSent(e.target.checked)} style={{ width: 'auto' }} /> Afficher aussi ceux qui l’ont déjà reçu</label>
      {pending.length === 0 && <p className="muted">Tous les membres validés ont reçu leur code.</p>}
      {pending.map(m => (
        <div className="adm-row" key={m.table + m.id}>
          <div className="top-line"><b>{m.name}</b><em>{KIND[m.kind]}</em>{m.sent && <em>envoyé le {new Date(m.sent).toLocaleDateString('fr-FR')}</em>}</div>
          <small><b>Code</b> : {m.code} · {m.whatsapp || m.phone}</small>
          <div className="act">
            {waLink(m, codeMessage(m)) && <a className="adm-btn wa" target="_blank" rel="noopener" href={waLink(m, codeMessage(m))} onClick={() => markSent(m)}>{m.sent ? 'Renvoyer le code' : 'Envoyer le code par WhatsApp'}</a>}
          </div>
        </div>
      ))}

      <h3 style={{ marginTop: 28 }}>Réglages</h3>
      {settings && (
        <form className="form-card" style={{ maxWidth: 560, margin: 0 }} onSubmit={saveSettings} key={JSON.stringify(settings)}>
          <label>Bonus par filleul validé (FCFA)<input name="referral_bonus_signup" type="number" min="0" step="50" defaultValue={settings.referral_bonus_signup} /></label>
          <label>Bonus à la première mise en relation payée du filleul (FCFA, 2 000 à 5 000)<input name="referral_bonus_active" type="number" min="2000" max="5000" step="500" defaultValue={settings.referral_bonus_active} /></label>
          <label>Palier « Ambassadeur » (filleuls validés)<input name="tier1" type="number" min="1" defaultValue={settings.tier1} /></label>
          <label>Palier « Argent » : passe devant dans les listes<input name="tier2" type="number" min="1" defaultValue={settings.tier2} /></label>
          <label>Palier « Or » : priorité maximale<input name="tier3" type="number" min="1" defaultValue={settings.tier3} /></label>
          <label>Frais de publication d’un terrain (FCFA)<input name="land_fee_xaf" type="number" min="0" step="1000" defaultValue={settings.land_fee_xaf} /></label>
          <button className="btn">Enregistrer les réglages</button>
        </form>
      )}
    </>
  );
}
