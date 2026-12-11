(() => {
  const mobileNavigation = document.createElement('link');
  mobileNavigation.rel = 'stylesheet';
  mobileNavigation.href = 'mobile-nav.css';
  document.head.append(mobileNavigation);
  const quickActionsStyle = document.createElement('link');
  quickActionsStyle.rel = 'stylesheet';
  quickActionsStyle.href = 'quick-actions.css';
  document.head.append(quickActionsStyle);
  const style = document.createElement('style');
  style.textContent = ".logo{font-size:0!important;width:170px!important;height:64px!important;flex:0 0 170px!important;background:url('assets/logo-agrojobers.jpg') center/contain no-repeat!important;display:block!important}.logo-mark,.logo span{display:none!important}.links a.active{color:#5f912d;position:relative}.links a.active:after{content:'';position:absolute;left:0;right:0;bottom:-30px;height:3px;background:#b9df58;border-radius:3px}.top .current-page{font-weight:700;color:#fff}@media(max-width:800px){.logo{width:135px!important;height:55px!important;flex-basis:135px!important}.links a.active:after{display:none}}";
  document.head.append(style);

  if (location.pathname.endsWith('index.html') || location.pathname.endsWith('/')) {
    const demoProfiles = document.createElement('script');
    demoProfiles.src = 'demo-content.js';
    document.head.append(demoProfiles);
  }

  const links = document.querySelector('.links');
  if (links && !links.querySelector('a[href="employeurs.html"]')) {
    const employers = document.createElement('a');
    employers.href = 'employeurs.html';
    employers.textContent = 'Voir les employeurs';
    links.insertBefore(employers, links.querySelector('a[href="poster-offre.html"]'));
  }
  if (links && !links.querySelector('a[href="offres.html"]')) {
    const offers = document.createElement('a');
    offers.href = 'offres.html';
    offers.textContent = 'Voir les offres';
    links.insertBefore(offers, links.querySelector('a[href="poster-offre.html"]'));
  }
  if (links && !links.querySelector('a[href="a-propos.html"]')) {
    const about = document.createElement('a');
    about.href = 'a-propos.html';
    about.textContent = 'À propos';
    links.append(about);
  }

  const file = location.pathname.split('/').pop() || 'index.html';
  const labels = {
    'index.html': 'Accueil', 'professionnels.html': 'Professionnels', 'prestataires.html': 'Prestataires',
    'employeurs.html': 'Employeurs', 'offres.html': 'Offres d’emploi', 'poster-offre.html': 'Publier une offre', 'blog.html': 'Blog',
    'connexion.html': 'Connexion', 'inscription.html': 'Inscription',
    'inscription-professionnel.html': 'Inscription professionnel',
    'inscription-prestataire.html': 'Inscription prestataire',
    'inscription-employeur.html': 'Inscription employeur', 'profil.html': 'Profil professionnel',
    'compte.html': 'Mon espace', 'a-propos.html': 'À propos d’Agrojobers'
  };
  document.querySelectorAll('.links a').forEach(link => {
    if (link.getAttribute('href') === file) link.classList.add('active');
  });

  const top = document.querySelector('.top');
  if (top) top.innerHTML = `<span class="current-page">Vous êtes ici : ${labels[file] || 'Agrojobers'}</span><span><a href="tel:+237675998580">📞 +237 675 998 580</a>&nbsp;&nbsp; <a href="mailto:contact.agrojobers@gmail.com">✉ contact.agrojobers@gmail.com</a></span>`;

  document.querySelectorAll('footer').forEach(footer => {
    footer.innerHTML = '<div><a class="logo" href="index.html"><i class="logo-mark">a</i>agro<span>jobers</span></a><p>Faire grandir l’emploi agricole,<br>un talent à la fois.</p></div><div><b>RECRUTER</b><a href="professionnels.html">Professionnels</a><a href="prestataires.html">Prestataires</a><a href="offres.html">Offres d’emploi</a><a href="employeurs.html">Employeurs</a><a href="poster-offre.html">Publier une offre</a></div><div><b>S’INSCRIRE</b><a href="inscription-professionnel.html">Professionnel</a><a href="inscription-prestataire.html">Entreprise prestataire</a><a href="inscription-employeur.html">Employeur</a><a href="a-propos.html">À propos</a></div><div><b>CONTACT</b><a href="tel:+237675998580">+237 675 998 580</a><a href="mailto:contact.agrojobers@gmail.com">contact.agrojobers@gmail.com</a><a href="admin.html">Accès administration</a></div>';
  });

  const nav = document.querySelector('.nav');
  const toggle = document.querySelector('.menu');
  document.querySelectorAll('input[name="consent_whatsapp_group"]').forEach(input => {
    input.required = false;
    const label = input.closest('label');
    if (label && !label.textContent.includes('facultatif')) label.append(' (facultatif)');
  });
  if (nav && !document.querySelector('.quick-actions')) {
    const quickActions = document.createElement('nav');
    quickActions.className = 'quick-actions';
    quickActions.setAttribute('aria-label', 'Actions rapides');
    quickActions.innerHTML = '<a class="profile-action" href="professionnels.html">Voir les profils</a><a href="poster-offre.html">Publier une offre</a><a href="connexion.html">Se connecter</a><a class="primary" href="inscription.html">S’inscrire gratuitement</a>';
    const hero = document.querySelector('main > .page-hero') || document.querySelector('.page-hero');
    if (hero) {
      hero.insertAdjacentElement('afterend', quickActions);
      const subnav = document.querySelector('.subnav');
      if (subnav) quickActions.insertAdjacentElement('afterend', subnav);
    } else {
      nav.insertAdjacentElement('afterend', quickActions);
    }
  }
  if (toggle) {
    toggle.setAttribute('aria-expanded', 'false');
    toggle.setAttribute('aria-label', 'Ouvrir le menu');
    toggle.onclick = () => {
      const open = nav.classList.toggle('open');
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'Fermer le menu' : 'Ouvrir le menu');
      toggle.textContent = open ? '×' : '☰';
    };
    nav.querySelectorAll('a').forEach(link => link.addEventListener('click', () => {
      if (innerWidth <= 800) { nav.classList.remove('open'); toggle.setAttribute('aria-expanded', 'false'); toggle.setAttribute('aria-label', 'Ouvrir le menu'); toggle.textContent = '☰'; }
    }));
  }
  if (file === 'connexion.html') {
    const loginForm = document.querySelector('form[data-login]');
    if (loginForm && !loginForm.querySelector('[data-admin-entry]')) {
      const adminEntry = document.createElement('a'); adminEntry.href = 'admin.html'; adminEntry.dataset.adminEntry = 'true'; adminEntry.textContent = 'Accès administrateur'; adminEntry.style.cssText = 'display:block;margin-top:18px;font-size:12px;font-weight:700;color:#5e8e30;text-align:center'; loginForm.append(adminEntry);
    }
  }

  const search = document.querySelector('[data-search]');
  if (search) search.oninput = () => document.querySelectorAll('[data-card]').forEach(card => {
    card.hidden = !card.textContent.toLowerCase().includes(search.value.toLowerCase());
  });

  const loadScript = src => new Promise((resolve, reject) => { const current = [...document.scripts].find(script => script.src.endsWith(src)); if (current) { if (window.supabase || src.includes('public-config')) return resolve(); current.addEventListener('load', resolve, { once: true }); current.addEventListener('error', reject, { once: true }); return; } const script = document.createElement('script'); script.src = src; script.onload = resolve; script.onerror = reject; document.head.append(script); });
  const hydrateSessionNavigation = async () => {
    if (!nav || file === 'admin.html') return;
    try {
      if (!window.AGROJOBERS_SUPABASE_CONFIG) await loadScript('/api/public-config.js');
      if (!window.supabase) await loadScript('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2');
      const config = window.AGROJOBERS_SUPABASE_CONFIG; if (!config) return;
      const db = window.agrojobersSupabase || window.supabase.createClient(config.url, config.key);
      const { data: { session } } = await db.auth.getSession(); if (!session) return;
      const actions = nav.querySelector('.actions');
      if (actions) { actions.replaceChildren(); const account = document.createElement('a'); account.href = 'compte.html'; account.textContent = 'Mon espace'; const logout = document.createElement('a'); logout.href = '#'; logout.className = 'btn'; logout.textContent = 'Déconnexion'; logout.onclick = async event => { event.preventDefault(); await db.auth.signOut(); location.href = 'index.html'; }; actions.append(account, logout); }
      document.querySelectorAll('.quick-actions a[href="connexion.html"],.quick-actions a[href="inscription.html"]').forEach(link => { if (link.href.endsWith('connexion.html')) { link.href = 'compte.html'; link.textContent = 'Mon espace'; } else { link.href = '#'; link.textContent = 'Déconnexion'; link.onclick = async event => { event.preventDefault(); await db.auth.signOut(); location.href = 'index.html'; }; } });
    } catch (_) { /* The public navigation remains available if Auth is temporarily unavailable. */ }
  };
  hydrateSessionNavigation();
  const loadLiveContent = async () => {
    if (!['index.html', 'poster-offre.html', 'professionnels.html', 'prestataires.html', 'profil.html'].includes(file)) return;
    try {
      if (file === 'professionnels.html') document.querySelector('.cards')?.setAttribute('data-live-profiles', '');
      if (file === 'prestataires.html') document.querySelector('.choice-grid')?.setAttribute('data-live-profiles', '');
      if (!window.AGROJOBERS_SUPABASE_CONFIG) await loadScript('/api/public-config.js');
      if (!window.supabase) await loadScript('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2');
      if (!window.agrojobersSupabase) await loadScript('supabase-client.js');
      const script = file === 'professionnels.html' || file === 'prestataires.html' ? 'directory.js' : file === 'profil.html' ? 'profile-data.js' : 'jobs.js';
      await loadScript(script);
    } catch (_) { /* static content remains usable if the data service is unavailable */ }
  };
  if (file === 'index.html' && !document.querySelector('[data-live-jobs]')) {
    const host = document.createElement('section'); host.className = 'wrap'; host.innerHTML = '<div class="heading"><p class="eyebrow">OFFRES D’EMPLOI</p><h2>Des opportunités agricoles près de chez vous.</h2><p>Postulez en quelques clics aux offres validées par Agrojobers.</p><a class="btn outline" href="offres.html">Voir toutes les offres →</a></div><div class="choice-grid" data-live-jobs><p>Chargement des offres disponibles…</p></div>';
    document.querySelector('main')?.append(host);
  }
  if (file === 'index.html') {
    const pricingText = document.querySelector('.pricing p:not(.eyebrow)');
    if (pricingText) pricingText.textContent = 'La consultation et le recrutement autonome sont gratuits pendant le lancement. Très bientôt, certaines options employeur deviendront payantes.';
    const pricingHeading = document.querySelector('.pricing h3'); if (pricingHeading) pricingHeading.textContent = 'Accompagnement Agrojobers';
  }
  if (file === 'poster-offre.html' && !document.querySelector('[data-live-jobs]')) {
    const heading = [...document.querySelectorAll('.heading')].find(node => node.textContent.includes('OFFRES ACTUELLEMENT'));
    if (heading) { const host = document.createElement('div'); host.className = 'choice-grid'; host.dataset.liveJobs = ''; heading.insertAdjacentElement('afterend', host); }
  }
  if (file === 'profil.html') {
    const back = new URLSearchParams(location.search).get('back') === 'prestataires' ? 'prestataires.html' : 'professionnels.html';
    const backLink = document.querySelector('.top a'); if (backLink) { backLink.href = back; backLink.textContent = back === 'prestataires.html' ? '← Voir les entreprises' : '← Retour aux profils'; }
  }
  loadLiveContent();
})();
