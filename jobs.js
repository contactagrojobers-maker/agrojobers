(() => {
  const db = window.agrojobersSupabase;
  const render = async () => {
    if (!db) return;
    const hosts = document.querySelectorAll('[data-live-jobs]'); if (!hosts.length) return;
    const { data: jobs, error } = await db.from('jobs').select('id,title,description,city,region,desired_role,created_at').eq('validation_status', 'approved').order('created_at', { ascending: false }).limit(12);
    if (error) return;
    hosts.forEach(host => {
      host.replaceChildren();
      if (!jobs?.length) { const empty = document.createElement('p'); empty.textContent = 'Aucune offre validée pour le moment. Revenez bientôt ou publiez votre besoin.'; host.append(empty); return; }
      jobs.forEach(job => { const card = document.createElement('article'); card.className = 'choice job-card'; const title = document.createElement('h3'); title.textContent = job.title; const meta = document.createElement('p'); meta.textContent = `${job.desired_role} · ${job.city || job.region || 'Cameroun'}`; const description = document.createElement('p'); description.textContent = (job.description || '').split('\n')[0].slice(0, 180); const apply = document.createElement('button'); apply.className = 'btn'; apply.textContent = 'Postuler →'; apply.onclick = () => applyForJob(job, card); card.append(title, meta, description, apply); host.append(card); });
    });
  };
  const applyForJob = async (job, card) => {
    const { data: { user } } = await db.auth.getUser();
    if (!user) { location.href = `connexion.html?next=offres.html`; return; }
    const message = window.prompt(`Message facultatif pour l’employeur de « ${job.title} » :`) || '';
    const { data, error } = await db.rpc('apply_to_job', { target_job: job.id, application_message: message });
    if (error) { window.alert(error.message); return; }
    const contact = data?.[0]; const notice = document.createElement('p'); notice.className = 'notice'; notice.textContent = contact?.employer_whatsapp || contact?.employer_phone ? `Candidature envoyée. Contact recruteur : ${contact.employer_whatsapp || contact.employer_phone}` : 'Candidature envoyée à l’employeur.'; card.append(notice);
  };
  render();
})();
