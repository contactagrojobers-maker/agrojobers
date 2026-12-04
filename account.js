(() => {
  const db = window.agrojobersSupabase;
  if (!db) return;
  const statusText = { draft: 'Brouillon', pending: 'Dossier en attente de validation', approved: 'Profil validé', rejected: 'Dossier à corriger' };
  const subscriptionText = { free: 'Formule gratuite', premium: 'Premium actif', expired: 'Premium expiré' };
  const note = (message, error = false) => { const target = document.querySelector('#document-form .notice'); target.textContent = message; target.style.display = 'block'; target.style.background = error ? '#fff0ed' : '#edf8e8'; target.style.color = error ? '#9b2e1c' : '#275d22'; };
  const imageTypes = new Set(['image/jpeg', 'image/png', 'image/webp']); const documentTypes = new Set(['application/pdf', 'image/jpeg', 'image/png', 'image/webp']);
  const validateFile = (file, bucket) => { const isAvatar = bucket === 'avatars'; const allowed = isAvatar ? imageTypes : documentTypes; const maxSize = isAvatar ? 5 * 1024 * 1024 : 10 * 1024 * 1024; if (!allowed.has(file.type)) return isAvatar ? 'La photo doit être au format JPG, PNG ou WebP.' : 'Les documents doivent être en PDF, JPG, PNG ou WebP.'; return file.size > maxSize ? (isAvatar ? 'La photo ne doit pas dépasser 5 Mo.' : 'Chaque document ne doit pas dépasser 10 Mo.') : ''; };
  const upload = async (bucket, userId, file, prefix) => { const validationError = validateFile(file, bucket); if (validationError) throw new Error(validationError); const safeName = file.name.toLowerCase().replace(/[^a-z0-9._-]/g, '-'); const path = `${userId}/${prefix}-${crypto.randomUUID()}-${safeName}`; const { error } = await db.storage.from(bucket).upload(path, file, { contentType: file.type }); if (error) throw error; return path; };
  async function load() {
    const { data: { user } } = await db.auth.getUser(); if (!user) { location.href = 'connexion.html'; return; }
    const [{ data: profile, error }, { count }, { data: notifications, error: notificationError }] = await Promise.all([db.from('profiles').select('*').eq('id', user.id).single(), db.from('jobs').select('*', { count: 'exact', head: true }).eq('employer_id', user.id), db.from('notifications').select('id,title,body,created_at').is('read_at', null).order('created_at', { ascending: false })]);
    if (error || !profile) { document.querySelector('#account-title').textContent = 'Votre compte est en cours de préparation.'; return; }
    document.querySelector('#account-title').textContent = `Bienvenue, ${profile.full_name}.`;
    document.querySelector('#account-subtitle').textContent = profile.roles.includes('employer') ? 'Vous pouvez publier et suivre vos offres depuis cet espace.' : 'Votre dossier est étudié par l’équipe Agrojobers avant publication.';
    document.querySelector('#account-status').textContent = statusText[profile.validation_status] || profile.validation_status;
    document.querySelector('#account-subscription').textContent = subscriptionText[profile.subscription_status] || 'Formule gratuite';
    document.querySelector('#account-jobs').textContent = `${count || 0} offre${count > 1 ? 's' : ''} déposée${count > 1 ? 's' : ''}`;
    if (profile.moderation_note && profile.validation_status === 'rejected') {
      document.querySelector('#account-subtitle').textContent = `Votre dossier doit être corrigé : ${profile.moderation_note}`;
    }
    if (profile.roles.includes('employer') || profile.roles.includes('admin')) {
      const reviewCard = document.createElement('article'); reviewCard.className = 'choice'; reviewCard.innerHTML = '<i>★</i><h3>Donner un avis</h3><p>Évaluez une collaboration avec un professionnel ou un prestataire.</p><a class="btn" href="laisser-avis.html">Laisser un avis →</a>';
      document.querySelector('.choice-grid').append(reviewCard);
    }
    if (!notificationError && notifications?.length) {
      const section = document.createElement('section'); section.className = 'form-card'; section.style.marginTop = '28px'; section.innerHTML = '<h2>Vos notifications</h2>';
      notifications.forEach(notification => { const item = document.createElement('div'); item.className = 'notice'; item.style.display = 'block'; item.innerHTML = `<b></b><br><span></span>`; item.querySelector('b').textContent = notification.title; item.querySelector('span').textContent = notification.body; section.append(item); });
      document.querySelector('#document-form').closest('.form-card').insertAdjacentElement('beforebegin', section);
    }
  }
  document.querySelector('#logout').addEventListener('click', async () => { await db.auth.signOut(); location.href = 'index.html'; });
  document.querySelector('#document-form').addEventListener('submit', async event => {
    event.preventDefault(); const { data: { user } } = await db.auth.getUser(); if (!user) return;
    const avatar = document.querySelector('#avatar').files[0]; const files = [...document.querySelector('#documents').files]; if (!avatar && !files.length) return note('Choisissez au moins un fichier.', true); if (files.length > 5) return note('Vous pouvez envoyer au maximum 5 documents à la fois.', true);
    const button = event.currentTarget.querySelector('button'); button.disabled = true;
    try {
      if (avatar) { const path = await upload('avatars', user.id, avatar, 'avatar'); const { error } = await db.from('profiles').update({ avatar_path: path }).eq('id', user.id); if (error) throw error; }
      for (const file of files) { const path = await upload('documents', user.id, file, 'document'); const type = file.name.toLowerCase().includes('cv') ? 'cv' : 'diploma'; const { error } = await db.from('documents').insert({ owner_id: user.id, document_type: type, storage_path: path, is_private: true }); if (error) throw error; }
      event.currentTarget.reset(); note('Vos fichiers ont été enregistrés de façon privée.');
    } catch (error) { note(error.message || 'Impossible d’enregistrer les fichiers.', true); } finally { button.disabled = false; }
  });
  load();
})();
