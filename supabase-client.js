(() => {
  const config = window.AGROJOBERS_SUPABASE_CONFIG;
  if (!config || !window.supabase) return;
  const db = window.supabase.createClient(config.url, config.key);
  window.agrojobersSupabase = db;
  const feedbackStyle = document.createElement('link'); feedbackStyle.rel = 'stylesheet'; feedbackStyle.href = 'feedback-modal.css'; document.head.append(feedbackStyle);
  const clean = value => String(value || '').trim();
  const split = value => clean(value).split(',').map(item => item.trim()).filter(Boolean);
  const MAX_AVATAR_SIZE = 5 * 1024 * 1024;
  const MAX_DOCUMENT_SIZE = 10 * 1024 * 1024;
  const imageTypes = new Set(['image/jpeg', 'image/png', 'image/webp']);
  const documentTypes = new Set(['application/pdf', 'image/jpeg', 'image/png', 'image/webp']);
  const validateFile = (file, kind) => {
    if (!file) return '';
    const isAvatar = kind === 'avatar'; const allowed = isAvatar ? imageTypes : documentTypes; const maxSize = isAvatar ? MAX_AVATAR_SIZE : MAX_DOCUMENT_SIZE;
    if (!allowed.has(file.type)) return isAvatar ? 'La photo doit être au format JPG, PNG ou WebP.' : 'Les documents doivent être en PDF, JPG, PNG ou WebP.';
    if (file.size > maxSize) return isAvatar ? 'La photo ne doit pas dépasser 5 Mo.' : 'Chaque document ne doit pas dépasser 10 Mo.';
    return '';
  };
  const validateFiles = form => {
    const photo = form.querySelector('input[type="file"][accept*="image"]')?.files?.[0]; const photoError = validateFile(photo, 'avatar'); if (photoError) return photoError;
    const documents = [...form.querySelectorAll('input[type="file"][multiple]')].flatMap(input => [...input.files]);
    if (documents.length > 5) return 'Vous pouvez envoyer au maximum 5 documents à la fois.';
    return documents.map(file => validateFile(file, 'document')).find(Boolean) || '';
  };
  const phonePattern = /^\+237\s?(?:[26]\d{2}\s?\d{3}\s?\d{3})$/;
  const show = (form, message, kind = 'success') => { let notice = form.querySelector('.notice'); if (!notice) { notice = document.createElement('div'); notice.className = 'notice'; form.append(notice); } notice.textContent = message; notice.style.display = 'block'; notice.style.background = kind === 'error' ? '#fff0ed' : '#edf8e8'; notice.style.color = kind === 'error' ? '#9b2e1c' : '#275d22'; };
  const modal = (title, message) => { const dialog = document.createElement('section'); dialog.className = 'feedback-modal'; dialog.setAttribute('role', 'dialog'); dialog.setAttribute('aria-modal', 'true'); dialog.innerHTML = `<div class="feedback-modal__card"><div class="feedback-modal__icon">✓</div><h2></h2><p></p><button class="btn" type="button">J’ai compris</button></div>`; dialog.querySelector('h2').textContent = title; dialog.querySelector('p').textContent = message; dialog.querySelector('button').onclick = () => dialog.remove(); document.body.append(dialog); };
  const setBusy = (form, busy) => { const button = form.querySelector('button[type="submit"], button:not([type])'); if (button) { button.disabled = busy; button.dataset.label ||= button.textContent; button.textContent = busy ? 'Traitement en cours…' : button.dataset.label; } };
  const formatPhone = value => { let digits = String(value || '').replace(/\D/g, ''); if (digits.startsWith('237')) digits = digits.slice(3); return digits ? `+237 ${digits.slice(0, 3)}${digits.length > 3 ? ` ${digits.slice(3, 6)}` : ''}${digits.length > 6 ? ` ${digits.slice(6, 9)}` : ''}` : ''; };
  const configurePhones = () => document.querySelectorAll('input[name="telephone"],input[name="whatsapp"],input[name="telephone_garant"]').forEach(input => {
    input.type = 'tel'; input.inputMode = 'tel'; input.placeholder = '+237 6XX XXX XXX'; input.pattern = '\\+237\\s?(?:[26]\\d{2}\\s?\\d{3}\\s?\\d{3})';
    input.addEventListener('input', () => { input.value = formatPhone(input.value); input.setCustomValidity(''); });
    input.addEventListener('blur', () => { if (input.value && !phonePattern.test(input.value)) input.setCustomValidity('Utilisez un numéro camerounais valide au format +237 6XX XXX XXX.'); });
  });
  configurePhones();
  const passwordStyle = document.createElement('style'); passwordStyle.textContent = '.password-toggle{display:block;margin:-2px 0 14px auto;padding:4px 9px;border:1px solid #b9cbbb;border-radius:7px;background:#fff;color:#275d22;font:600 12px DM Sans,Arial,sans-serif;cursor:pointer}.password-toggle:hover{background:#edf8e8}'; document.head.append(passwordStyle);
  document.querySelectorAll('input[type="password"]').forEach(input => { const toggle = document.createElement('button'); toggle.type = 'button'; toggle.className = 'password-toggle'; toggle.textContent = 'Afficher'; toggle.setAttribute('aria-label', 'Afficher le mot de passe'); toggle.onclick = () => { const visible = input.type === 'text'; input.type = visible ? 'password' : 'text'; toggle.textContent = visible ? 'Afficher' : 'Masquer'; toggle.setAttribute('aria-label', visible ? 'Afficher le mot de passe' : 'Masquer le mot de passe'); }; input.insertAdjacentElement('afterend', toggle); });
  const documentHint = [...document.querySelectorAll('label')].find(label => label.textContent.includes('CV et diplômes'))?.querySelector('small'); if (documentHint) documentHint.textContent = '(à ajouter depuis votre espace personnel si nécessaire)';
  const validatePhones = form => { let valid = true; form.querySelectorAll('input[name="telephone"],input[name="whatsapp"],input[name="telephone_garant"]').forEach(input => { if (input.value) input.value = formatPhone(input.value); const incorrect = input.value && !phonePattern.test(input.value); input.setCustomValidity(incorrect ? 'Utilisez un numéro camerounais valide au format +237 6XX XXX XXX.' : ''); valid &&= !incorrect; }); return valid; };
  const offerPayload = form => { const values = new FormData(form); return { title: clean(values.get('poste')), region: clean(values.get('region')), desired_role: clean(values.get('niveau')), description: `${clean(values.get('description'))}\n\nMode de recrutement : ${clean(values.get('service'))}` }; };
  const submitOffer = async (user, offer) => { const { error } = await db.from('jobs').insert({ employer_id: user.id, ...offer, validation_status: 'pending' }); if (error) throw error; localStorage.removeItem('agrojobers_pending_offer'); };
  const upload = async (bucket, userId, file, category) => { if (!file) return null; const validationError = validateFile(file, bucket === 'avatars' ? 'avatar' : 'document'); if (validationError) throw new Error(validationError); const safeName = file.name.toLowerCase().replace(/[^a-z0-9._-]/g, '-'); const path = `${userId}/${category}-${crypto.randomUUID()}-${safeName}`; const { error } = await db.storage.from(bucket).upload(path, file, { upsert: false, contentType: file.type }); if (error) throw error; return path; };
  async function uploadFiles(form, userId, kind) {
    const photo = form.querySelector('input[type="file"][accept="image/*"]')?.files?.[0];
    if (photo) { const avatarPath = await upload('avatars', userId, photo, 'avatar'); const { error } = await db.from('profiles').update({ avatar_path: avatarPath }).eq('id', userId); if (error) throw error; }
    const files = [...form.querySelectorAll('input[type="file"][multiple]')].flatMap(input => [...input.files]);
    for (const file of files) { const path = await upload('documents', userId, file, kind === 'provider' ? 'legal' : 'cv'); const documentType = kind === 'provider' ? 'legal_document' : file.name.toLowerCase().includes('cv') ? 'cv' : 'diploma'; const { error } = await db.from('documents').insert({ owner_id: userId, document_type: documentType, storage_path: path, is_private: true }); if (error) throw error; }
  }
  async function register(form, kind) {
    if (!validatePhones(form) || !form.reportValidity()) return;
    const fileError = validateFiles(form); if (fileError) return show(form, fileError, 'error');
    const data = new FormData(form); const email = clean(data.get('email')).toLowerCase(); const password = clean(data.get('password')); const confirmation = clean(data.get('password_confirmation'));
    if (password.length < 8) return show(form, 'Choisissez un mot de passe d’au moins 8 caractères.', 'error'); if (password !== confirmation) return show(form, 'Les deux mots de passe ne correspondent pas.', 'error');
    const name = kind === 'provider' ? clean(data.get('entreprise')) : `${clean(data.get('nom'))} ${clean(data.get('prenom'))}`.trim();
    const metadata = { registration_type: kind, full_name: name, phone: clean(data.get('telephone')), whatsapp_phone: clean(data.get('whatsapp')), city: clean(data.get('ville')), bio: clean(data.get('bio') || data.get('presentation') || data.get('activite')), skills: split(data.get('competences')), services: split(data.get('services')), guarantor_name: clean(data.get('garant')), guarantor_phone: clean(data.get('telephone_garant')), company_name: kind === 'provider' ? name : '', consent_whatsapp_group: data.get('consent_whatsapp_group') === 'on' };
    setBusy(form, true);
    try {
      const { data: authData, error } = await db.auth.signUp({ email, password, options: { data: metadata, emailRedirectTo: `${location.origin}/connexion.html` } });
      if (error) throw error; if (!authData.user) throw new Error('La création du compte n’a pas abouti.');
      if (!authData.session) { show(form, 'Votre inscription est enregistrée. Vérifiez votre e-mail pour activer votre compte.'); modal('Votre inscription est enregistrée', 'Un e-mail vient de vous être envoyé. Cliquez sur le bouton « Confirmer mon adresse e-mail », puis connectez-vous pour accéder à votre espace Agrojobers.'); form.reset(); return; }
      await uploadFiles(form, authData.user.id, kind);
      const savedOffer = localStorage.getItem('agrojobers_pending_offer');
      if (kind === 'employer' && savedOffer) { await submitOffer(authData.user, JSON.parse(savedOffer)); show(form, 'Votre compte est créé et votre offre est transmise à Agrojobers pour validation.'); modal('Compte créé, offre transmise', 'Votre offre est maintenant en attente de validation par Agrojobers. Vous serez notifié dès sa publication.'); setTimeout(() => location.href = 'compte.html?offer=submitted', 1800); return; }
      const confirmation = kind === 'employer' ? 'Votre compte employeur est prêt. Vous pouvez publier une offre agricole.' : 'Votre dossier est transmis à Agrojobers. Il sera visible après validation par notre équipe.'; show(form, confirmation); modal('Votre inscription est enregistrée', confirmation); setTimeout(() => location.href = kind === 'employer' ? 'poster-offre.html' : 'compte.html', 1800);
    } catch (error) { const message = error.message || ''; show(form, /invalid api key/i.test(message) ? 'Configuration Supabase invalide : vérifiez la clé publique dans Vercel.' : /email rate limit exceeded/i.test(message) ? 'Trop d’e-mails ont été envoyés par le service d’essai. Réessayez plus tard ou activez l’inscription sans confirmation e-mail.' : /invalid path specified/i.test(message) ? 'L’adresse de confirmation e-mail doit être autorisée dans Supabase. Contactez Agrojobers ou réessayez après configuration.' : (message || 'Une erreur est survenue. Réessayez.'), 'error'); }
    finally { setBusy(form, false); }
  }
  document.querySelectorAll('form[data-registration]').forEach(form => form.addEventListener('submit', event => { event.preventDefault(); register(form, form.dataset.registration); }));
  const login = document.querySelector('form[data-login]');
  if (login) {
    const params = new URLSearchParams(location.search); if (params.get('reason') === 'offer') show(login, 'Pour que votre offre soit publiée, connectez-vous si vous avez déjà un compte ou inscrivez-vous comme employeur.');
    login.addEventListener('submit', async event => { event.preventDefault(); if (!login.reportValidity()) return; const data = new FormData(login); setBusy(login, true); try { const { data: authData, error } = await db.auth.signInWithPassword({ email: clean(data.get('email')).toLowerCase(), password: clean(data.get('password')) }); if (error) throw error; const savedOffer = localStorage.getItem('agrojobers_pending_offer'); if (savedOffer) { await submitOffer(authData.user, JSON.parse(savedOffer)); location.href = 'compte.html?offer=submitted'; return; } const next = params.get('next'); location.href = next === 'poster-offre.html' || next === 'admin.html' ? next : 'compte.html'; } catch (error) { show(login, /invalid login credentials/i.test(error.message || '') ? 'Adresse e-mail ou mot de passe incorrect. Utilisez « Mot de passe oublié ? » si nécessaire.' : (error.message || 'Connexion impossible.'), 'error'); } finally { setBusy(login, false); } });
  }
  const recoveryRequest = document.querySelector('form[data-password-recovery-request]');
  const passwordReset = document.querySelector('form[data-password-reset]');
  const showPasswordReset = () => { if (passwordReset) { passwordReset.hidden = false; if (recoveryRequest) recoveryRequest.hidden = true; } };
  if (location.hash.includes('type=recovery')) showPasswordReset();
  db.auth.onAuthStateChange((event) => { if (event === 'PASSWORD_RECOVERY') showPasswordReset(); });
  if (recoveryRequest) recoveryRequest.addEventListener('submit', async event => {
    event.preventDefault(); if (!recoveryRequest.reportValidity()) return; const email = clean(new FormData(recoveryRequest).get('email')).toLowerCase(); setBusy(recoveryRequest, true);
    try { const { error } = await db.auth.resetPasswordForEmail(email, { redirectTo: `${location.origin}/mot-de-passe-oublie.html` }); if (error) throw error; show(recoveryRequest, 'Si cette adresse correspond à un compte, un e-mail de réinitialisation vient d’être envoyé. Vérifiez aussi vos courriers indésirables.'); }
    catch (error) { show(recoveryRequest, error.message || 'Impossible d’envoyer le lien. Réessayez plus tard.', 'error'); }
    finally { setBusy(recoveryRequest, false); }
  });
  if (passwordReset) passwordReset.addEventListener('submit', async event => {
    event.preventDefault(); if (!passwordReset.reportValidity()) return; const values = new FormData(passwordReset); const password = clean(values.get('password')); if (password !== clean(values.get('password_confirmation'))) return show(passwordReset, 'Les deux mots de passe ne correspondent pas.', 'error'); setBusy(passwordReset, true);
    try { const { error } = await db.auth.updateUser({ password }); if (error) throw error; show(passwordReset, 'Votre mot de passe a été enregistré. Vous pouvez maintenant vous connecter.'); await db.auth.signOut(); setTimeout(() => location.href = 'connexion.html', 1400); }
    catch (error) { show(passwordReset, error.message || 'Le lien a expiré. Demandez un nouveau lien.', 'error'); }
    finally { setBusy(passwordReset, false); }
  });
  const job = document.querySelector('form[data-job]');
  if (job) job.addEventListener('submit', async event => { event.preventDefault(); if (!job.reportValidity()) return; const offer = offerPayload(job); setBusy(job, true); try { const { data: sessionData } = await db.auth.getUser(); if (!sessionData.user) { localStorage.setItem('agrojobers_pending_offer', JSON.stringify(offer)); location.href = 'connexion.html?next=poster-offre.html&reason=offer'; return; } await submitOffer(sessionData.user, offer); show(job, 'Votre offre a été transmise à Agrojobers pour validation. Vous serez notifié dès sa publication.'); job.reset(); } catch (error) { show(job, error.message || 'Envoi impossible.', 'error'); } finally { setBusy(job, false); } });
})();
