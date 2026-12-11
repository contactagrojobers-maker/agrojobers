'use client';
import { useState } from 'react';
import { memberDb } from '../../../lib/memberClient.js';

const WA = process.env.NEXT_PUBLIC_ADMIN_WHATSAPP || '237675998580';

export default function LoginForm() {
  const [state, setState] = useState({ busy: false, msg: '' });

  async function submit(e) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const n = String(f.get('phone') ?? '').replace(/[\s.+-]/g, '').replace(/^237/, '');
    if (!/^[26]\d{8}$/.test(n)) return setState({ busy: false, msg: 'Numéro invalide. Format : 6XX XXX XXX.' });
    setState({ busy: true, msg: '' });
    const { error } = await memberDb().auth.signInWithPassword({ email: `m237${n}@agrojobers.vercel.app`, password: String(f.get('password') ?? '') });
    if (error) return setState({ busy: false, msg: 'Numéro ou mot de passe incorrect.' });
    window.location.href = '/espace';
  }

  return (
    <form className="form-card" onSubmit={submit}>
      <label>Téléphone<input name="phone" type="tel" required placeholder="+237 6XX XXX XXX" /></label>
      <label>Mot de passe<input name="password" type="password" required autoComplete="current-password" /></label>
      <button className="btn" disabled={state.busy}>{state.busy ? 'Connexion…' : 'Se connecter'}</button>
      {state.msg && <div className="msg err">{state.msg}</div>}
      <p className="muted" style={{ fontSize: 13 }}>Mot de passe oublié ? <a href={`https://wa.me/${WA}?text=${encodeURIComponent('Bonjour Agrojobers, j’ai oublié mon mot de passe.')}`} target="_blank" rel="noopener">Écrivez-nous sur WhatsApp</a>.</p>
    </form>
  );
}
