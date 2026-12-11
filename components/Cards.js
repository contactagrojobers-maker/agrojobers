import { REGIONS, initials, wa } from '../lib/catalogue.js';

const Cover = ({ name, src }) => (
  <div className="pc-img">{src ? <img src={src} alt={name} loading="lazy" /> : <span>{initials(name)}</span>}</div>
);

export const PageHead = ({ eyebrow, title, text }) => (
  <section className="page-hero small"><div><p className="eyebrow">{eyebrow}</p><h1>{title}</h1>{text && <p>{text}</p>}</div></section>
);

export const Filter = ({ action, sp = {}, placeholder }) => (
  <form className="filterbar" action={action} method="get">
    <input name="q" defaultValue={sp.q ?? ''} placeholder={placeholder} />
    <select name="region" defaultValue={sp.region ?? ''}>
      <option value="">Toutes les régions</option>
      {REGIONS.map(r => <option key={r}>{r}</option>)}
    </select>
    <button className="btn">Rechercher →</button>
  </form>
);

export const Empty = ({ filtered }) => (
  <p className="muted">{filtered ? 'Aucun résultat pour cette recherche.' : 'Bientôt disponible.'}</p>
);

export const ProCard = ({ p }) => (
  <article className="profile-card">
    <Cover name={p.full_name} src={p.photo} />
    <div>
      <h3>{p.full_name}</h3>
      <p>{p.job_title} · {p.city}</p>
      {(p.skills ?? []).slice(0, 3).map(s => <small key={s}>{s}</small>)}
      <a href={wa(`Bonjour Agrojobers, je souhaite contacter le professionnel « ${p.full_name} » (réf. ${p.id.slice(0, 8)}).`)}>Contacter via Agrojobers →</a>
    </div>
  </article>
);

export const ProviderCard = ({ p }) => (
  <article className="profile-card">
    <Cover name={p.company_name} src={p.photo} />
    <div>
      <h3>{p.company_name}</h3>
      <p>{p.city} · {p.description}</p>
      {(p.services ?? []).slice(0, 3).map(s => <small key={s}>{s}</small>)}
      <a href={wa(`Bonjour Agrojobers, je souhaite contacter l’entreprise « ${p.company_name} » (réf. ${p.id.slice(0, 8)}).`)}>Contacter via Agrojobers →</a>
    </div>
  </article>
);

export const OfferCard = ({ o }) => (
  <article className="profile-card offer">
    <div>
      <h3>{o.title}</h3>
      <p>{o.city || o.region}</p>
      <p>{o.description}</p>
      <small>{o.wanted_level}</small>
      <a href={wa(`Bonjour Agrojobers, je suis intéressé(e) par l’offre « ${o.title} » (réf. ${o.id.slice(0, 8)}).`)}>Postuler via Agrojobers →</a>
    </div>
  </article>
);
