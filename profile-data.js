(() => {
  const id = new URLSearchParams(location.search).get('id'); const db = window.agrojobersSupabase;
  if (!id || !db) return;
  Promise.all([db.from('public_catalogue_profiles').select('*').eq('id', id).single(), db.from('reviews').select('rating,comment').eq('target_id', id).eq('status', 'published').order('created_at', { ascending: false })]).then(([profileResult, reviewsResult]) => {
    const profile = profileResult.data; if (!profile) return;
    document.title = `${profile.company_name || profile.full_name} | Agrojobers`;
    const heading = document.querySelector('.profile-head'); if (heading) { heading.querySelector('h1').textContent = profile.company_name || profile.full_name; heading.querySelector('.profile-head p').textContent = `${(profile.roles || []).includes('provider') ? 'Entreprise prestataire' : 'Professionnel agricole'} · ${profile.city || 'Cameroun'}`; }
    const details = document.querySelector('.details'); if (!details) return;
    const about = details.querySelector('h2 + p'); if (about) about.textContent = profile.bio || 'Profil validé par Agrojobers.';
    const skillText = (profile.skills || profile.services || []).join(' · '); const skillHeading = [...details.querySelectorAll('h2')].find(node => node.textContent.includes('Compétences')); if (skillHeading?.nextElementSibling) skillHeading.nextElementSibling.textContent = skillText || 'Informations à compléter.';
    const reviewsHeading = [...details.querySelectorAll('h2')].find(node => node.textContent.includes('Avis')); if (reviewsHeading) { let node = reviewsHeading.nextElementSibling; while (node && !node.matches('h2')) { const next = node.nextElementSibling; node.remove(); node = next; } (reviewsResult.data || []).forEach(review => { const box = document.createElement('div'); box.className = 'review'; const title = document.createElement('b'); title.textContent = `${'★'.repeat(review.rating)}`; const text = document.createElement('p'); text.textContent = review.comment; box.append(title, text); reviewsHeading.insertAdjacentElement('afterend', box); }); }
  });
})();
