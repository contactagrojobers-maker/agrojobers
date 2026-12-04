(() => {
  for (const href of ['admin-refine.css', 'admin-brand.css', 'admin-dossiers.css']) { const link = document.createElement('link'); link.rel = 'stylesheet'; link.href = href; document.head.append(link); }
  const addScript = src => new Promise((resolve, reject) => { const tag = document.createElement('script'); tag.src = src; tag.onload = resolve; tag.onerror = () => reject(new Error(`Impossible de charger ${src}`)); document.head.append(tag); });
  const side = document.querySelector('#side');
  document.querySelector('#toggle').onclick = () => side.classList.toggle('open');
  document.querySelector('#search').oninput = event => { const query = event.target.value.toLowerCase(); document.querySelectorAll('.request').forEach(row => row.hidden = !row.textContent.toLowerCase().includes(query)); };
  document.querySelectorAll('.export').forEach(button => button.onclick = () => document.querySelector('#status').textContent = 'Liste préparée : vérifiez les consentements avant création du groupe.');
  const safeText = value => String(value || '').replace(/[<>]/g, '');
  const setText = (selector, value) => { const node = document.querySelector(selector); if (node) node.textContent = value; };
  const requestRow = (item, type, db) => {
    const row = document.createElement('div'); row.className = 'request'; const title = document.createElement('b'); title.textContent = item.full_name || item.title || 'Demande';
    const description = document.createElement('span'); description.textContent = type === 'Offre' ? `${item.desired_role || 'Profil'} · ${item.region || 'Cameroun'}` : `${item.city || 'Cameroun'} · Dossier à vérifier`;
    const tag = document.createElement('em'); tag.textContent = type;
    const view = document.createElement('button'); view.className = 'approve'; view.textContent = 'Voir le dossier'; view.onclick = () => showDossier(db, type, item.id);
    const action = document.createElement('button'); action.className = 'approve'; action.textContent = type === 'Offre' ? 'Publier' : 'Valider';
    action.onclick = async () => { action.disabled = true; const { error } = await db.from(type === 'Offre' ? 'jobs' : 'profiles').update({ validation_status: 'approved' }).eq('id', item.id); if (error) { action.disabled = false; action.textContent = 'Réessayer'; setText('#status', error.message); return; } await db.from('admin_notifications').update({ read_at: new Date().toISOString() }).eq('subject_id', item.id).is('read_at', null); action.textContent = type === 'Offre' ? 'Publié ✓' : 'Validé ✓'; row.style.opacity = '.55'; setText('#status', 'Validation enregistrée. Actualisez la page pour mettre à jour les statistiques.'); };
    row.append(title, description, tag, view, action); return row;
  };
  const loadAdminNotifications = async db => {
    let target = document.querySelector('#admin-notifications');
    if (!target) { const host = document.querySelector('#dashboard .panels section:nth-child(2)'); if (!host) return; target = document.createElement('div'); target.id = 'admin-notifications'; host.append(target); }
    const { data, error } = await db.from('admin_notifications').select('id,title,body,created_at').is('read_at', null).order('created_at', { ascending: false }).limit(5);
    if (error) { target.textContent = ''; return; }
    target.replaceChildren();
    if (!data?.length) { const empty = document.createElement('p'); empty.textContent = 'Aucune nouvelle notification.'; target.append(empty); return; }
    data.forEach(notification => { const item = document.createElement('div'); item.className = 'request'; const title = document.createElement('b'); title.textContent = notification.title; const body = document.createElement('span'); body.textContent = notification.body; const date = document.createElement('em'); date.textContent = new Intl.DateTimeFormat('fr-CM', { dateStyle: 'short', timeStyle: 'short' }).format(new Date(notification.created_at)); item.append(title, body, date); target.append(item); });
  };
  const addField = (container, label, value) => { if (value === null || value === undefined || value === '') return; const line = document.createElement('p'); const key = document.createElement('b'); key.textContent = `${label} : `; const content = document.createElement('span'); content.textContent = Array.isArray(value) ? value.join(', ') : value; line.append(key, content); container.append(line); };
  const dossierPanel = () => { let panel = document.querySelector('#dossier-detail'); if (!panel) { panel = document.createElement('section'); panel.id = 'dossier-detail'; panel.className = 'panel'; document.querySelector('#validation').insertAdjacentElement('afterend', panel); } return panel; };
  const showDossier = async (db, type, id) => {
    const panel = dossierPanel(); panel.replaceChildren(); const loading = document.createElement('p'); loading.textContent = 'Chargement du dossier…'; panel.append(loading);
    const table = type === 'Offre' ? 'jobs' : 'profiles'; const { data: item, error } = await db.from(table).select('*').eq('id', id).single();
    if (error || !item) { panel.textContent = 'Impossible de charger ce dossier.'; return; }
    panel.replaceChildren(); const kicker = document.createElement('p'); kicker.className = 'kicker'; kicker.textContent = type === 'Offre' ? 'OFFRE D’EMPLOI' : 'DOSSIER PROFIL'; const title = document.createElement('h2'); title.textContent = item.full_name || item.title || 'Dossier'; const status = document.createElement('p'); status.textContent = `Statut : ${item.validation_status || '—'}`; panel.append(kicker, title, status);
    if (type === 'Offre') { addField(panel, 'Profil recherché', item.desired_role); addField(panel, 'Région', item.region); addField(panel, 'Description', item.description); }
    else {
      addField(panel, 'Téléphone', item.phone); addField(panel, 'WhatsApp', item.whatsapp_phone); addField(panel, 'Ville', item.city); addField(panel, 'Rôles', item.roles); addField(panel, 'Présentation', item.bio);
      const [professional, provider, documents, reviews] = await Promise.all([db.from('professional_details').select('*').eq('profile_id', id).maybeSingle(), db.from('provider_details').select('*').eq('profile_id', id).maybeSingle(), db.from('documents').select('document_type,storage_path,created_at').eq('owner_id', id), db.from('reviews').select('id,rating,comment,status,created_at').eq('target_id', id).order('created_at', { ascending: false })]);
      const details = professional.data || provider.data; if (details) { const subtitle = document.createElement('h3'); subtitle.textContent = 'Informations complémentaires'; panel.append(subtitle); addField(panel, 'Compétences / services', details.skills || details.services); addField(panel, 'Entreprise', details.company_name); addField(panel, 'Garant', details.guarantor_name); addField(panel, 'Téléphone garant', details.guarantor_phone); }
      if (documents.data?.length) { const subtitle = document.createElement('h3'); subtitle.textContent = 'Documents privés'; panel.append(subtitle); documents.data.forEach(documentItem => { const button = document.createElement('button'); button.className = 'approve'; button.textContent = `Voir ${documentItem.document_type}`; button.onclick = async () => { const { data: link, error: linkError } = await db.storage.from('documents').createSignedUrl(documentItem.storage_path, 60); if (!linkError && link?.signedUrl) window.open(link.signedUrl, '_blank', 'noopener'); }; panel.append(button); }); }
      if (reviews.data?.length) { const subtitle = document.createElement('h3'); subtitle.textContent = 'Avis reçus'; panel.append(subtitle); reviews.data.forEach(review => { const line = document.createElement('p'); const content = document.createElement('span'); content.textContent = `${'★'.repeat(review.rating)} · ${review.status} — ${review.comment}`; line.append(content); if (review.status === 'pending') { const publish = document.createElement('button'); publish.className = 'approve'; publish.textContent = 'Publier'; publish.onclick = async () => { publish.disabled = true; const { error: reviewError } = await db.from('reviews').update({ status: 'published' }).eq('id', review.id); if (reviewError) { publish.disabled = false; publish.textContent = 'Réessayer'; return; } publish.textContent = 'Publié ✓'; }; line.append(document.createTextNode(' '), publish); } panel.append(line); }); }
    }
    const noteTitle = document.createElement('h3'); noteTitle.textContent = 'Observation interne'; const note = document.createElement('textarea'); note.rows = 4; note.maxLength = 2000; note.placeholder = 'Motif de validation, de refus ou note de suivi…'; note.value = item.moderation_note || '';
    const save = document.createElement('button'); save.className = 'approve'; save.textContent = 'Enregistrer l’observation'; save.onclick = async () => { save.disabled = true; const { error: saveError } = await db.from(table).update({ moderation_note: note.value.trim() || null }).eq('id', id); save.textContent = saveError ? 'Réessayer' : 'Observation enregistrée ✓'; save.disabled = Boolean(saveError); };
    const reject = document.createElement('button'); reject.className = 'approve reject'; reject.textContent = 'Refuser le dossier'; reject.onclick = async () => {
      const reason = note.value.trim();
      if (!reason) { note.focus(); note.setCustomValidity('Indiquez le motif du refus pour le demandeur.'); note.reportValidity(); note.setCustomValidity(''); return; }
      if (!window.confirm('Refuser ce dossier ? Le demandeur verra le motif dans son espace personnel.')) return;
      reject.disabled = true;
      const { error: rejectError } = await db.from(table).update({ validation_status: 'rejected', moderation_note: reason }).eq('id', id);
      if (rejectError) { reject.disabled = false; reject.textContent = 'Réessayer le refus'; return; }
      status.textContent = 'Statut : rejected'; reject.textContent = 'Dossier refusé ✓'; setText('#status', 'Refus enregistré et motif transmis dans l’espace du demandeur.');
    };
    panel.append(noteTitle, note, save, reject);
  };
  const loadDirectory = async db => {
    let panel = document.querySelector('#admin-directory'); if (!panel) { panel = document.createElement('section'); panel.id = 'admin-directory'; panel.className = 'panel'; const heading = document.createElement('h2'); heading.textContent = 'Tous les dossiers de la plateforme'; panel.append(heading); document.querySelector('#validation').insertAdjacentElement('afterend', panel); }
    panel.querySelectorAll('.request').forEach(row => row.remove()); const [profiles, jobs] = await Promise.all([db.from('profiles').select('id,full_name,city,roles,validation_status').order('created_at', { ascending: false }).limit(100), db.from('jobs').select('id,title,region,desired_role,validation_status').order('created_at', { ascending: false }).limit(100)]); if (profiles.error || jobs.error) return;
    const append = (item, type) => { const row = document.createElement('div'); row.className = 'request'; const name = document.createElement('b'); name.textContent = item.full_name || item.title; const info = document.createElement('span'); info.textContent = type === 'Offre' ? `${item.desired_role || 'Offre'} · ${item.region || 'Cameroun'}` : `${item.city || 'Cameroun'} · ${(item.roles || []).join(', ')}`; const tag = document.createElement('em'); tag.textContent = item.validation_status; const view = document.createElement('button'); view.className = 'approve'; view.textContent = 'Voir le dossier'; view.onclick = () => showDossier(db, type, item.id); row.append(name, info, tag, view); panel.append(row); };
    (profiles.data || []).forEach(item => append(item, 'Profil')); (jobs.data || []).forEach(item => append(item, 'Offre'));
  };
  async function boot() {
    await addScript('/api/public-config.js'); await addScript('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2');
    if (!window.AGROJOBERS_SUPABASE_CONFIG) throw new Error('Configuration Supabase indisponible. Vérifiez les variables Vercel.');
    const db = window.supabase.createClient(window.AGROJOBERS_SUPABASE_CONFIG.url, window.AGROJOBERS_SUPABASE_CONFIG.key);
    // Une session peut avoir expiré entre la connexion et l'ouverture du tableau de bord.
    // Dans ce cas, on renvoie simplement vers la connexion plutôt que d'afficher une erreur Supabase.
    const { data: { session } } = await db.auth.getSession();
    if (!session) { location.href = 'connexion.html?next=admin.html'; return; }
    const { data: { user }, error: authError } = await db.auth.getUser();
    if (authError || !user) { await db.auth.signOut(); location.href = 'connexion.html?next=admin.html'; return; }
    const { data: me, error: meError } = await db.from('profiles').select('full_name, roles').eq('id', user.id).single(); if (meError) throw meError;
    if (!me?.roles?.includes('admin')) { document.querySelector('main').innerHTML = '<section class="panel"><p class="kicker">ACCÈS PROTÉGÉ</p><h2>Cet espace est réservé aux administrateurs.</h2><p>Connectez-vous avec le compte administrateur Agrojobers ou contactez la direction.</p><a class="approve" href="index.html">Retour au site</a></section>'; side.style.display = 'none'; return; }
    setText('header h1', `Bonjour, ${safeText(me.full_name)} 👋`); setText('#admin-name', me.full_name); setText('#admin-date', new Intl.DateTimeFormat('fr-CM', { dateStyle: 'full' }).format(new Date()));
    const sinceWeek = new Date(Date.now() - 7 * 86400000).toISOString(); const sinceMonth = new Date(Date.now() - 30 * 86400000).toISOString();
    const results = await Promise.all([db.from('profiles').select('*', { count: 'exact', head: true }).contains('roles', ['professional']), db.from('profiles').select('*', { count: 'exact', head: true }).contains('roles', ['provider']), db.from('profiles').select('*', { count: 'exact', head: true }).contains('roles', ['employer']), db.from('jobs').select('*', { count: 'exact', head: true }), db.from('profiles').select('*', { count: 'exact', head: true }).gte('created_at', sinceWeek), db.from('profiles').select('*', { count: 'exact', head: true }).gte('created_at', sinceMonth), db.from('profiles').select('id,full_name,city,roles').eq('validation_status', 'pending').order('created_at', { ascending: false }).limit(12), db.from('jobs').select('id,title,desired_role,region').eq('validation_status', 'pending').order('created_at', { ascending: false }).limit(12)]);
    const failed = results.find(result => result.error); if (failed) throw failed.error;
    const [professionals, providers, employers, jobs, thisWeek, thisMonth, profilesPending, jobsPending] = results;
    document.querySelectorAll('.stats article > b').forEach((node, index) => node.textContent = [professionals.count, providers.count, employers.count, jobs.count][index] ?? 0);
    setText('#recent-registrations', `${thisWeek.count || 0} nouvelle${thisWeek.count > 1 ? 's' : ''} inscription${thisWeek.count > 1 ? 's' : ''} sur les 7 derniers jours.`); setText('#monthly-registrations', `${thisMonth.count || 0} inscription${thisMonth.count > 1 ? 's' : ''} sur les 30 derniers jours.`);
    const pending = [...(profilesPending.data || []).map(item => ({ item, type: item.roles.includes('provider') ? 'Prestataire' : 'Professionnel' })), ...(jobsPending.data || []).map(item => ({ item, type: 'Offre' }))];
    setText('#pending-badge', pending.length); setText('#pending-summary', `${pending.length} demande${pending.length > 1 ? 's' : ''} réellement en attente de validation.`);
    const list = document.querySelector('#validation'); list.querySelectorAll('.request').forEach(row => row.remove()); if (!pending.length) { const empty = document.createElement('div'); empty.className = 'request'; empty.textContent = 'Aucune demande en attente pour le moment.'; list.append(empty); } pending.forEach(({ item, type }) => list.append(requestRow(item, type, db)));
    await loadAdminNotifications(db);
    await loadDirectory(db);
  }
  boot().catch(error => { document.querySelector('main').innerHTML = `<section class="panel"><p class="kicker">CONNEXION AUX DONNÉES</p><h2>Les statistiques ne sont pas disponibles.</h2><p>${safeText(error.message)}</p><p>Vérifiez les migrations Supabase, le rôle administrateur et les variables Vercel, puis actualisez.</p></section>`; });
})();
