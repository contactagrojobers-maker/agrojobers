(() => {
  const db = window.agrojobersSupabase;
  if (!db) return;
  const providerPage = location.pathname.endsWith('prestataires.html');
  const target = document.querySelector('[data-live-profiles]'); if (!target) return;
  db.from('public_catalogue_profiles').select('*').order('created_at', { ascending: false }).then(({ data, error }) => {
    if (error) return;
    const desired = providerPage ? 'provider' : 'professional'; const profiles = (data || []).filter(profile => (profile.roles || []).includes(desired));
    target.replaceChildren();
    if (!profiles.length) { const empty = document.createElement('p'); empty.textContent = 'Aucun profil validé pour le moment.'; target.append(empty); return; }
    profiles.forEach(profile => { const card = document.createElement('article'); card.className = providerPage ? 'choice' : 'profile-card'; const title = document.createElement('h3'); title.textContent = profile.company_name || profile.full_name; const text = document.createElement('p'); text.textContent = `${profile.city || 'Cameroun'} · ${(profile.skills || profile.services || []).join(' · ') || 'Profil agricole vérifié'}`; const link = document.createElement('a'); link.className = providerPage ? 'btn' : ''; link.href = `profil.html?id=${profile.id}&back=${providerPage ? 'prestataires' : 'professionnels'}`; link.textContent = providerPage ? 'Voir l’entreprise' : 'Voir le profil →'; card.append(title, text, link); target.append(card); });
  });
})();
