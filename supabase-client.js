(() => {
  const config = window.AGROJOBERS_SUPABASE_CONFIG;
  if (!config || !window.supabase) return;
  const db = window.supabase.createClient(config.url, config.key);
  window.agrojobersSupabase = db;

  const show = (form, message, kind = 'success') => {
    let notice = form.querySelector('.notice');
    if (!notice) { notice = document.createElement('div'); notice.className = 'notice'; form.append(notice); }
    notice.textContent = message; notice.style.display = 'block';
    notice.style.background = kind === 'error' ? '#fff0ed' : '#edf8e8';
    notice.style.color = kind === 'error' ? '#9b2e1c' : '#275d22';
  };
  const setBusy = (form, busy) => {
    const button = form.querySelector('button[type="submit"], button:not([type])');
    if (button) { button.disabled = busy; button.dataset.label ||= button.textContent; button.textContent = busy ? 'Traitement en cours…' : button.dataset.label; }
  };
  const clean = value => String(value || '').trim();
  const split = value => clean(value).split(',').map(item => item.trim()).filter(Boolean);
  const upload = async (bucket, userId, file, category) => {
    if (!file) return null;
    const safeName = file.name.toLowerCase().replace(/[^a-z0-9._-]/g, '-');
    const path = `${userId}/${category}-${crypto.randomUUID()}-${safeName}`;
    const { error } = await db.storage.from(bucket).upload(path, file, { upsert: false, contentType: file.type });
    if (error) throw error; return path;
  };

  async function uploadFiles(form, userId, kind) {
    const photo = form.querySelector('input[type="file"][accept="image/*"]')?.files?.[0];
    if (photo) {
      const avatarPath = await upload('avatars', userId, photo, 'avatar');
      const { error } = await db.from('profiles').update({ avatar_path: avatarPath }).eq('id', userId);
      if (error) throw error;
    }
    const files = [...form.querySelectorAll('input[type="file"][multiple]')].flatMap(input => [...input.files]);
    for (const file of files) {
      const path = await upload('documents', userId, file, kind === 'provider' ? 'legal' : 'cv');
      const documentType = kind === 'provider' ? 'legal_document' : file.name.toLowerCase().includes('cv') ? 'cv' : 'diploma';
      const { error } = await db.from('documents').insert({ owner_id: userId, document_type: documentType, storage_path: path, is_private: true });
      if (error) throw error;
    }
  }

  async function register(form, kind) {
    if (!form.reportValidity()) return;
    const data = new FormData(form); const email = clean(data.get('email')).toLowerCase();
    const password = clean(data.get('password')); const confirmation = clean(data.get('password_confirmation'));
    if (password.length < 8) return show(form, 'Choisissez un mot de passe d’au moins 8 caractères.', 'error');
    if (password !== confirmation) return show(form, 'Les deux mots de passe ne correspondent pas.', 'error');
    const name = kind === 'provider' ? clean(data.get('entreprise')) : `${clean(data.get('nom'))} ${clean(data.get('prenom'))}`.trim();
    const metadata = { registration_type: kind, full_name: name, phone: clean(data.get('telephone')), whatsapp_phone: clean(data.get('whatsapp')), city: clean(data.get('ville')), bio: clean(data.get('bio') || data.get('presentation') || data.get('activite')), skills: split(data.get('competences')), services: split(data.get('services')), guarantor_name: clean(data.get('garant')), guarantor_phone: clean(data.get('telephone_garant')), company_name: kind === 'provider' ? name : '', consent_whatsapp_group: data.get('consent_whatsapp_group') === 'on' };
    setBusy(form, true);
    try {
      const { data: authData, error } = await db.auth.signUp({ email, password, options: { data: metadata, emailRedirectTo: `${location.origin}/connexion.html?confirmed=1` } });
      if (error) throw error; if (!authData.user) throw new Error('La création du compte n’a pas abouti.');
      if (!authData.session) { show(form, 'Compte créé. Vérifiez votre e-mail puis connectez-vous pour finaliser le dépôt de vos documents.'); form.reset(); return; }
      await uploadFiles(form, authData.user.id, kind);
      show(form, kind === 'employer' ? 'Votre compte employeur est créé. Vous pouvez maintenant publier une offre.' : 'Votre dossier est envoyé. Il sera visible après validation par Agrojobers.');
      setTimeout(() => { location.href = kind === 'employer' ? 'poster-offre.html' : 'compte.html'; }, 1300);
    } catch (error) { show(form, error.message || 'Une erreur est survenue. Réessayez.', 'error'); }
    finally { setBusy(form, false); }
  }

  document.querySelectorAll('form[data-registration]').forEach(form => form.addEventListener('submit', event => { event.preventDefault(); register(form, form.dataset.registration); }));
  const login = document.querySelector('form[data-login]');
  if (login) login.addEventListener('submit', async event => {
    event.preventDefault(); if (!login.reportValidity()) return; const data = new FormData(login); setBusy(login, true);
    try { const { error } = await db.auth.signInWithPassword({ email: clean(data.get('email')).toLowerCase(), password: clean(data.get('password')) }); if (error) throw error; location.href = 'compte.html'; }
    catch (error) { show(login, error.message || 'Connexion impossible.', 'error'); } finally { setBusy(login, false); }
  });
  const job = document.querySelector('form[data-job]');
  if (job) job.addEventListener('submit', async event => {
    event.preventDefault(); if (!job.reportValidity()) return; setBusy(job, true);
    try {
      const { data: sessionData } = await db.auth.getUser(); if (!sessionData.user) { location.href = 'connexion.html?next=poster-offre.html'; return; }
      const values = new FormData(job); const { error } = await db.from('jobs').insert({ employer_id: sessionData.user.id, title: clean(values.get('poste')), region: clean(values.get('region')), desired_role: clean(values.get('niveau')), description: `${clean(values.get('description'))}\n\nMode de recrutement : ${clean(values.get('service'))}`, validation_status: 'pending' });
      if (error) throw error; show(job, 'Votre offre a été transmise à Agrojobers pour validation.'); job.reset();
    } catch (error) { show(job, error.message || 'Envoi impossible.', 'error'); } finally { setBusy(job, false); }
  });
})();
