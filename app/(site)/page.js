import { publicDb, serverDb } from '../../lib/db.js';

export const revalidate = 60;
const WA = process.env.NEXT_PUBLIC_ADMIN_WHATSAPP || '237675998580';
const wa = text => `https://wa.me/${WA}?text=${encodeURIComponent(text)}`;
const initials = name => name.split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase();

async function signedPhotos(paths) {
  const clean = paths.filter(Boolean);
  if (!clean.length) return {};
  const { data } = await serverDb().storage.from('media').createSignedUrls(clean, 3600);
  return Object.fromEntries((data ?? []).map(d => [d.path, d.signedUrl]));
}

export default async function Home() {
  const db = publicDb();
  const [pros, provs, offers] = await Promise.all([
    db.from('public_professionals').select('*').order('created_at', { ascending: false }).limit(24),
    db.from('public_providers').select('*').order('created_at', { ascending: false }).limit(24),
    db.from('public_job_offers').select('*').order('created_at', { ascending: false }).limit(24),
  ]);
  const photos = await signedPhotos([...(pros.data ?? []).map(p => p.photo_path), ...(provs.data ?? []).map(p => p.logo_path)]);

  const Avatar = ({ name, src }) => (
    <div className="pc-img">{src ? <img src={src} alt={name} loading="lazy" /> : <span>{initials(name)}</span>}</div>
  );
  const Empty = () => <p className="muted">Bientôt disponible.</p>;

  return (
    <>
      <section className="page-hero">
        <div>
          <p className="eyebrow">Le talent agricole, au bon endroit</p>
          <h1>Trouvez rapidement un ouvrier, technicien, ingénieur ou prestataire agricole.</h1>
          <p>Agrojobers relie les employeurs aux professionnels et entreprises qualifiés pour faire avancer chaque projet agricole au Cameroun.</p>
          <p><a className="btn" href="#professionnels">Trouver un profil →</a> <a className="btn outline" href="/rejoindre">Publier une offre</a></p>
        </div>
        <div className="illustration"><img src="/hero.webp" alt="Professionnelle agricole camerounaise" /></div>
      </section>

      <section className="wrap">
        <div className="choice-grid">
          <a className="choice" href="#professionnels"><i>⌕</i><h3>Recruter un professionnel</h3><p>Des profils contrôlés par notre équipe, par métier et par région.</p></a>
          <a className="choice" href="#prestataires"><i>▦</i><h3>Recruter un prestataire</h3><p>Des entreprises pour vos travaux, votre logistique ou vos conseils.</p></a>
          <a className="choice" href="/rejoindre"><i>＋</i><h3>Publier une offre</h3><p>Décrivez votre besoin : nous le validons puis le publions.</p></a>
        </div>
      </section>

      <section className="pricing-band">
        <div className="wrap pricing-in">
          <div>
            <p className="eyebrow light">POUR LES EMPLOYEURS</p>
            <h2>Nous faisons la mise en relation pour vous.</h2>
            <p>Cliquez sur « Contacter via Agrojobers » sur le profil choisi : notre équipe vous met en relation et vous accompagne dans le recrutement.</p>
          </div>
          <div>
            <h3>Recrutement accompagné</h3>
            <div className="price-grid"><div><b>20 000 F</b><span>Ouvrier</span></div><div><b>30 000 F</b><span>Technicien</span></div><div><b>40 000 F</b><span>Ingénieur</span></div></div>
            <a className="btn lime" href={wa('Bonjour Agrojobers, je souhaite confier mon recrutement.')}>Confier mon recrutement</a>
          </div>
        </div>
      </section>

      <section className="wrap" id="professionnels">
        <div className="heading"><p className="eyebrow">PROFESSIONNELS</p><h2>Des professionnels prêts à vous accompagner.</h2></div>
        <div className="cards">
          {(pros.data ?? []).map(p => (
            <article className="profile-card" key={p.id}>
              <Avatar name={p.full_name} src={photos[p.photo_path]} />
              <div>
                <h3>{p.full_name}</h3>
                <p>{p.job_title} · {p.city}</p>
                {(p.skills ?? []).slice(0, 3).map(s => <small key={s}>{s}</small>)}
                <a href={wa(`Bonjour Agrojobers, je souhaite contacter le professionnel « ${p.full_name} » (réf. ${p.id.slice(0, 8)}).`)}>Contacter via Agrojobers →</a>
              </div>
            </article>
          ))}
        </div>
        {!(pros.data ?? []).length && <Empty />}
      </section>

      <section className="wrap" id="prestataires">
        <div className="heading"><p className="eyebrow">ENTREPRISES PRESTATAIRES</p><h2>Des entreprises pour vos besoins agricoles.</h2></div>
        <div className="cards">
          {(provs.data ?? []).map(p => (
            <article className="profile-card" key={p.id}>
              <Avatar name={p.company_name} src={photos[p.logo_path]} />
              <div>
                <h3>{p.company_name}</h3>
                <p>{p.city} · {p.description}</p>
                {(p.services ?? []).slice(0, 3).map(s => <small key={s}>{s}</small>)}
                <a href={wa(`Bonjour Agrojobers, je souhaite contacter l’entreprise « ${p.company_name} » (réf. ${p.id.slice(0, 8)}).`)}>Contacter via Agrojobers →</a>
              </div>
            </article>
          ))}
        </div>
        {!(provs.data ?? []).length && <Empty />}
      </section>

      <section className="wrap" id="offres">
        <div className="heading"><p className="eyebrow">OFFRES D’EMPLOI</p><h2>Les dernières offres validées.</h2></div>
        <div className="cards">
          {(offers.data ?? []).map(o => (
            <article className="profile-card offer" key={o.id}>
              <div>
                <h3>{o.title}</h3>
                <p>{o.city || o.region}</p>
                <p>{o.description}</p>
                <small>{o.wanted_level}</small>
                <a href={wa(`Bonjour Agrojobers, je suis intéressé(e) par l’offre « ${o.title} » (réf. ${o.id.slice(0, 8)}).`)}>Postuler via Agrojobers →</a>
              </div>
            </article>
          ))}
        </div>
        {!(offers.data ?? []).length && <Empty />}
      </section>
    </>
  );
}
