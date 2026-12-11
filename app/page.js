import { publicDb, serverDb } from '../lib/db.js';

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

  const Avatar = ({ name, src }) => <div className="av">{src ? <img src={src} alt={name} /> : initials(name)}</div>;

  return (
    <>
      <h1>Trouvez un professionnel, un prestataire ou un emploi agricole.</h1>
      <p><a className="btn" href="/rejoindre">S’inscrire ou publier une offre</a></p>

      <h2>Professionnels</h2>
      <div className="grid">
        {(pros.data ?? []).map(p => (
          <article className="card" key={p.id}>
            <Avatar name={p.full_name} src={photos[p.photo_path]} />
            <h3>{p.full_name}</h3><p>{p.job_title} · {p.city}</p><p>{(p.skills ?? []).join(' · ')}</p>
            <a className="btn alt sm" href={wa(`Bonjour Agrojobers, je souhaite contacter le professionnel « ${p.full_name} » (réf. ${p.id.slice(0, 8)}).`)}>Contacter via Agrojobers</a>
          </article>
        ))}
      </div>

      <h2>Entreprises prestataires</h2>
      <div className="grid">
        {(provs.data ?? []).map(p => (
          <article className="card" key={p.id}>
            <Avatar name={p.company_name} src={photos[p.logo_path]} />
            <h3>{p.company_name}</h3><p>{p.city} · {(p.services ?? []).join(' · ')}</p><p>{p.description}</p>
            <a className="btn alt sm" href={wa(`Bonjour Agrojobers, je souhaite contacter l’entreprise « ${p.company_name} » (réf. ${p.id.slice(0, 8)}).`)}>Contacter via Agrojobers</a>
          </article>
        ))}
      </div>

      <h2>Offres d’emploi</h2>
      <div className="grid">
        {(offers.data ?? []).map(o => (
          <article className="card" key={o.id}>
            <h3>{o.title}</h3><p>{o.wanted_level} · {o.city || o.region}</p><p>{o.description}</p>
            <a className="btn alt sm" href={wa(`Bonjour Agrojobers, je suis intéressé(e) par l’offre « ${o.title} » (réf. ${o.id.slice(0, 8)}).`)}>Postuler via Agrojobers</a>
          </article>
        ))}
      </div>
    </>
  );
}
