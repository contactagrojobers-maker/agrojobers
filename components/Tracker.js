'use client';
import { useEffect } from 'react';
import { usePathname } from 'next/navigation';

// Compte les visiteurs uniques sans cookie ni IP : un identifiant aléatoire anonyme reste dans le navigateur.
export default function Tracker() {
  const path = usePathname();
  useEffect(() => {
    try {
      let vid = localStorage.getItem('aj_vid');
      if (!vid) { vid = crypto.randomUUID(); localStorage.setItem('aj_vid', vid); }
      const key = `aj_seen_${path}`;
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, '1');
      fetch('/api/track', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ path, vid }), keepalive: true }).catch(() => {});
    } catch { /* navigation privée : on ne compte pas */ }
  }, [path]);
  return null;
}
