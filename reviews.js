(() => {
  const db = window.agrojobersSupabase;
  const form = document.querySelector('#review-form');
  const target = document.querySelector('#review-target');
  const notice = document.querySelector('#review-form .notice');
  const tell = (message, error = false) => { notice.textContent = message; notice.style.display = 'block'; notice.style.background = error ? '#fff0ed' : '#edf8e8'; notice.style.color = error ? '#9b2e1c' : '#275d22'; };
  if (!db || !form) return;
  let author;
  async function load() {
    const { data: { user } } = await db.auth.getUser();
    if (!user) { location.href = 'connexion.html?next=laisser-avis.html'; return; }
    const { data: profile, error: profileError } = await db.from('profiles').select('id,roles').eq('id', user.id).single();
    if (profileError || !profile || !(profile.roles || []).some(role => role === 'employer' || role === 'admin')) { form.replaceWith(Object.assign(document.createElement('p'), { textContent: 'Seuls les employeurs et les administrateurs connectés peuvent laisser un avis.' })); return; }
    author = profile;
    const { data, error } = await db.from('public_catalogue_profiles').select('id,full_name,roles,city').order('full_name');
    if (error) { tell('Impossible de charger les profils pour le moment.', true); return; }
    target.replaceChildren(); const placeholder = document.createElement('option'); placeholder.value = ''; placeholder.textContent = 'Choisissez un profil'; target.append(placeholder);
    (data || []).filter(item => (item.roles || []).some(role => role === 'professional' || role === 'provider')).forEach(item => { const option = document.createElement('option'); option.value = item.id; option.textContent = `${item.full_name}${item.city ? ` · ${item.city}` : ''}`; target.append(option); });
    if (target.options.length === 1) tell('Aucun professionnel ou prestataire validé n’est encore disponible.', true);
  }
  form.addEventListener('submit', async event => {
    event.preventDefault(); if (!author) return;
    const button = form.querySelector('button'); button.disabled = true;
    const { error } = await db.from('reviews').insert({ author_id: author.id, target_id: target.value, rating: Number(document.querySelector('#review-rating').value), comment: document.querySelector('#review-comment').value.trim(), status: 'pending' });
    button.disabled = false;
    if (error) { tell('Votre avis n’a pas pu être envoyé. Vérifiez les informations et réessayez.', true); return; }
    form.reset(); tell('Merci. Votre avis a été transmis à Agrojobers pour vérification avant publication.');
  });
  load();
})();
