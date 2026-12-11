'use client';
import { useEffect, useRef } from 'react';

// Vérification anti-robot Cloudflare. N'affiche rien tant que NEXT_PUBLIC_TURNSTILE_SITE_KEY n'est pas défini.
// Le jeton est ajouté automatiquement au formulaire (champ « cf-turnstile-response »).
const KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;

function loadScript() {
  if (window.turnstile) return Promise.resolve();
  window.__turnstileLoading ??= new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
    s.async = true; s.onload = resolve; s.onerror = reject;
    document.head.appendChild(s);
  });
  return window.__turnstileLoading;
}

// À appeler après un envoi refusé : un jeton ne sert qu'une fois.
export const resetTurnstile = () => { try { window.turnstile?.reset(); } catch { /* rien à réinitialiser */ } };

export default function Turnstile() {
  const ref = useRef(null);
  useEffect(() => {
    if (!KEY) return;
    let widget, stopped = false;
    loadScript().then(() => {
      if (!stopped && ref.current && window.turnstile) widget = window.turnstile.render(ref.current, { sitekey: KEY });
    }).catch(() => {});
    return () => { stopped = true; try { if (widget !== undefined) window.turnstile.remove(widget); } catch { /* déjà retiré */ } };
  }, []);
  return KEY ? <div ref={ref} className="ts-box" /> : null;
}
