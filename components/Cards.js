import { LEVELS, REGIONS, domainFor, initials, wa } from '../lib/catalogue.js';
import Detail from './Detail.js';
import Stars from './Stars.js';
import { money, surface } from '../lib/format.js';
import { TIER_NAMES } from '../lib/referral.js';
import { taskImage } from '../lib/tasks.js';

const years = n => (n > 0 ? `${n} an${n > 1 ? 's' : ''} d’expérience` : null);
const place = x => [x.city, x.region].filter(Boolean).join(', ');
const since = d => (d ? new Date(d).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' }) : null);
const day = d => (d ? new Date(d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }) : null);
const domainImage = d => (d ? `/images/metier-${d.slug}.webp` : null);
const DEFAULT_IMG = '/images/choix-offre.webp';

const Cover = ({ name, src, domain, fallback = false }) => (
  <div className="pc-img">
    {src ? <img src={src} alt={name} loading="lazy" />
      : domain ? <><img src={domainImage(domain)} alt="" loading="lazy" /><span className="tag">{domain.label}</span></>
      : fallback ? <img src={DEFAULT_IMG} alt="" loading="lazy" />
      : <span className="ini">{initials(name)}</span>}
  </div>
);

export const PageHead = ({ eyebrow, title, text, image }) => (
  <section className={`page-hero small ${image ? 'banner' : ''}`} style={image ? { '--img': `url(${image})` } : undefined}>
    <div><p className="eyebrow">{eyebrow}</p><h1>{title}</h1>{text && <p>{text}</p>}</div>
  </section>
);

export const Filter = ({ action, sp = {}, placeholder, levels = true, levelLabel = 'Toutes les catégories', tasksOption = false }) => (
  <form className="filterbar" action={action} method="get">
    <input name="q" defaultValue={sp.q ?? ''} placeholder={placeholder} />
    <input name="city" defaultValue={sp.city ?? ''} placeholder="Ville" />
    {levels && (
      <select name="level" defaultValue={sp.level ?? ''}>
        <option value="">{levelLabel}</option>
        {Object.entries(LEVELS).filter(([k]) => k !== 'autre').map(([k, v]) => <option key={k} value={k}>{v}</option>)}
      </select>
    )}
    <select name="region" defaultValue={sp.region ?? ''}>
      <option value="">Toutes les régions</option>
      {REGIONS.map(r => <option key={r}>{r}</option>)}
    </select>
    {tasksOption && <label className="check"><input type="checkbox" name="tasks" value="1" defaultChecked={sp.tasks === '1'} /> Disponible pour tâches ponctuelles</label>}
    <button className="btn">Rechercher →</button>
  </form>
);

export const isFiltered = sp => Boolean(sp.q || sp.city || sp.level || sp.region || sp.tasks);

export const Empty = ({ filtered }) => (
  <p className="muted">{filtered ? 'Aucun résultat pour cette recherche.' : 'Bientôt disponible.'}</p>
);

export const ProCard = ({ p }) => {
  const domain = domainFor(p.job_title, p.skills);
  const skills = p.skills ?? [];
  return (
    <article className="profile-card">
      <Cover name={p.full_name} src={p.photo} domain={domain} />
      <div>
        <h3>{p.full_name}</h3>
        <p className="role">{p.job_title}</p>
        <Stars rating={p.rating} />
        {p.verified && <span className="badge-ok">✓ Diplôme vérifié</span>}
        {p.ambassador_level > 0 && <span className="badge-amb">★ {TIER_NAMES[p.ambassador_level]}</span>}
        {p.recommended && <span className="badge-rec">Recommandé</span>}
        {p.available_for_tasks && <span className="badge-task">Disponible pour tâches ponctuelles</span>}
        <p className="meta">{[LEVELS[p.level], years(p.experience_years), p.city].filter(Boolean).join(' · ')}</p>
        {p.bio && <p className="excerpt">{p.bio}</p>}
        <div className="chips">{skills.slice(0, 3).map(s => <small key={s}>{s}</small>)}</div>
        <Detail title={p.full_name} subtitle={p.job_title} image={p.photo || domainImage(domain)} tag={p.photo ? null : domain?.label}
          facts={[['Niveau', LEVELS[p.level]], ['Expérience', years(p.experience_years)], ['Localisation', place(p)], ['Membre depuis', since(p.created_at)]].filter(([, v]) => v)}
          chips={skills} text={p.bio}
          cta={wa(`Bonjour Agrojobers, je souhaite contacter le professionnel « ${p.full_name} » (réf. ${p.id.slice(0, 8)}).`)} ctaLabel="Contacter via Agrojobers" contact={{ kind: 'professional', id: p.id }} review={{ kind: 'professional', id: p.id }} works={{ kind: 'professional', id: p.id }} verified={p.verified} />
      </div>
    </article>
  );
};

export const ProviderCard = ({ p }) => {
  const domain = domainFor(p.company_name, p.services, p.description);
  const services = p.services ?? [];
  return (
    <article className="profile-card">
      <Cover name={p.company_name} src={p.photo} domain={domain} fallback />
      <div>
        <h3>{p.company_name}</h3>
        <Stars rating={p.rating} />
        {p.verified && <span className="badge-ok">✓ Diplôme vérifié</span>}
        {p.ambassador_level > 0 && <span className="badge-amb">★ {TIER_NAMES[p.ambassador_level]}</span>}
        {p.recommended && <span className="badge-rec">Recommandé</span>}
        {p.available_for_tasks && <span className="badge-task">Disponible pour tâches ponctuelles</span>}
        <p className="meta">{place(p)}</p>
        {p.description && <p className="excerpt">{p.description}</p>}
        <div className="chips">{services.slice(0, 3).map(s => <small key={s}>{s}</small>)}</div>
        <Detail title={p.company_name} subtitle="Entreprise prestataire" image={p.photo || domainImage(domain) || DEFAULT_IMG} tag={p.photo ? null : domain?.label}
          facts={[['Localisation', place(p)], ['Membre depuis', since(p.created_at)]].filter(([, v]) => v)} chips={services} text={p.description}
          cta={wa(`Bonjour Agrojobers, je souhaite contacter l’entreprise « ${p.company_name} » (réf. ${p.id.slice(0, 8)}).`)} ctaLabel="Contacter via Agrojobers" contact={{ kind: 'provider', id: p.id }} review={{ kind: 'provider', id: p.id }} works={{ kind: 'provider', id: p.id }} verified={p.verified} />
      </div>
    </article>
  );
};

export const OfferCard = ({ o }) => {
  const domain = domainFor(o.title, o.description);
  const tImg = o.kind === 'task' ? taskImage(o.task_type) : null;
  return (
    <article className="profile-card offer">
      <Cover name={o.title} src={tImg} domain={domain} fallback />
      <div>
        <h3>{o.title}</h3>
        <p className="meta">{[o.kind === 'task' ? 'Tâche ponctuelle' : null, o.employer_name, o.kind === 'task' ? null : LEVELS[o.wanted_level], o.city || o.region].filter(Boolean).join(' · ')}</p>
        <p className="excerpt">{o.description}</p>
        <div className="chips">{[o.task_type, o.contract_type, money(o.salary)].filter(Boolean).map(s => <small key={s}>{s}</small>)}</div>
        <Detail title={o.title} subtitle={o.kind === 'task' ? 'Tâche ponctuelle' : 'Offre d’emploi'} image={tImg || domainImage(domain) || DEFAULT_IMG} tag={tImg ? o.task_type : domain?.label}
          facts={[['Employeur', o.employer_name], ['Type de tâche', o.task_type], ['Contrat', o.contract_type], ['Niveau recherché', o.kind === 'task' ? null : LEVELS[o.wanted_level]], [o.kind === 'task' ? 'Budget' : 'Salaire', money(o.salary)], ['Localisation', place(o)], [o.kind === 'task' ? 'Date souhaitée' : 'Date limite', day(o.deadline)], ['Publiée en', since(o.created_at)]].filter(([, v]) => v)} text={o.description}
          cta={wa(`Bonjour Agrojobers, je suis intéressé(e) par l’offre « ${o.title} » (réf. ${o.id.slice(0, 8)}).`)} ctaLabel={o.kind === 'task' ? 'Proposer mes services via Agrojobers' : 'Postuler via Agrojobers'} review={o.employer_id ? { kind: 'employer', id: o.employer_id, label: o.employer_name } : null} />
      </div>
    </article>
  );
};

const LAND_KIND = { agricole: 'Terrain agricole', habitation: 'Terrain d’habitation' };
const TITLE_TYPE = { titre_foncier: 'Titre foncier', certificat_propriete: 'Certificat de propriété', attestation_vente: 'Attestation de vente', autre: 'Autre document' };
const LAND_IMG = { agricole: '/images/terrain-agricole.webp', habitation: '/images/terrain-habitation.webp' };
const ROLE = { proprietaire: 'Propriétaire', demarcheur: 'Démarcheur' };

export const LandCard = ({ l }) => (
  <article className="profile-card offer">
    <div className="pc-img">{l.photos?.[0] ? <img src={l.photos[0]} alt={l.title} loading="lazy" /> : <img src={LAND_IMG[l.kind]} alt="" loading="lazy" />}<span className="tag">{LAND_KIND[l.kind]}</span></div>
    <div>
      <h3>{l.title}</h3>
      <span className="badge-ok">✓ Pièces examinées</span>
      <p className="meta">{[surface(l.surface_m2), [l.locality, l.city].filter(Boolean).join(', '), l.region].filter(Boolean).join(' · ')}</p>
      <p className="price">{l.price_xaf ? money(String(l.price_xaf)) : 'Prix sur demande'}{l.negotiable ? ' · négociable' : ''}</p>
      {l.description && <p className="excerpt">{l.description}</p>}
      <div className="chips">{[ROLE[l.seller_role], TITLE_TYPE[l.title_type]].filter(Boolean).map(x => <small key={x}>{x}</small>)}</div>
      <Detail title={l.title} subtitle={LAND_KIND[l.kind]} image={l.photos?.[0] || LAND_IMG[l.kind]} tag={LAND_KIND[l.kind]} photos={l.photos?.slice(1)}
        facts={[['Prix', l.price_xaf ? money(String(l.price_xaf)) + (l.negotiable ? ' (négociable)' : '') : null], ['Superficie', surface(l.surface_m2)], ['Localisation', [l.locality, l.city, l.region].filter(Boolean).join(', ')],
          ['Vendeur', ROLE[l.seller_role]], ['Document', TITLE_TYPE[l.title_type]], ['Annonce publiée le', day(l.published_at)]].filter(([, v]) => v)}
        text={(l.description ? l.description + '\n\n' : '') + 'Agrojobers a examiné les pièces fournies par le vendeur, mais n’en garantit ni l’authenticité ni la validité du titre. Agrojobers met seulement en relation acheteurs et vendeurs : elle n’est pas partie à la vente et ne perçoit aucun paiement lié au prix du terrain. Visitez le terrain, rencontrez le propriétaire et faites contrôler le titre auprès des services des Domaines (et d’un notaire) avant tout paiement. Voir nos conditions d’utilisation.'}
        cta={wa(`Bonjour Agrojobers, je suis intéressé(e) par le terrain « ${l.title} » (réf. ${l.id.slice(0, 8)}).`)} ctaLabel="Contacter via Agrojobers" contact={{ kind: 'land', id: l.id }} />
    </div>
  </article>
);
