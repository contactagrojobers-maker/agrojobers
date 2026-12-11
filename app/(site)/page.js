import { listPros, listProviders, listOffers, wa } from '../../lib/catalogue.js';
import { ProCard, ProviderCard, OfferCard, Empty } from '../../components/Cards.js';

export const dynamic = 'force-dynamic';

const Block = ({ id, tone, eyebrow, title, text, href, children, empty }) => (
  <section className={`sec ${tone}`} id={id}>
    <div className="wrap">
      <div className="heading"><p className="eyebrow">{eyebrow}</p><h2>{title}</h2>{text && <p className="lead">{text}</p>}</div>
      <div className="cards">{children}</div>
      {empty && <Empty />}
      <p className="more"><a className="btn outline" href={href}>Voir tout →</a></p>
    </div>
  </section>
);

export default async function Home() {
  const [pros, provs, offers] = await Promise.all([listPros({ limit: 3 }), listProviders({ limit: 3 }), listOffers({ limit: 3 })]);
  return (
    <>
      <section className="page-hero">
        <div>
          <p className="eyebrow">Le talent agricole, au bon endroit</p>
          <h1>Trouvez facilement votre professionnel agricole avec Agrojobers.</h1>
          <p>Ouvriers, techniciens, ingénieurs agronomes et entreprises prestataires : Agrojobers relie les employeurs aux bons profils partout au Cameroun.</p>
          <ul className="roles"><li>Ouvrier</li><li>Technicien</li><li>Ingénieur agro</li><li>Entreprise prestataire</li></ul>
          <p className="cta"><a className="btn" href="/professionnels">Trouver un profil →</a> <a className="btn outline" href="/rejoindre">Publier une offre</a></p>
        </div>
        <div className="illustration"><img src="/images/accueil-hero.webp" alt="Professionnelle agricole camerounaise" /></div>
      </section>

      <section className="sec">
        <div className="wrap">
        <div className="heading"><p className="eyebrow">PAR OÙ COMMENCER</p><h2>Que souhaitez-vous faire ?</h2></div>
        <div className="choice-grid">
          <a className="choice" href="/professionnels"><div className="ch-img"><img src="/images/choix-professionnel.webp" alt="" loading="lazy" /></div><h3>Recruter un professionnel</h3><p>Des profils contrôlés par notre équipe, par métier et par région.</p></a>
          <a className="choice" href="/prestataires"><div className="ch-img"><img src="/images/choix-prestataire.webp" alt="" loading="lazy" /></div><h3>Recruter un prestataire</h3><p>Des entreprises pour vos travaux, votre logistique ou vos conseils.</p></a>
          <a className="choice" href="/rejoindre"><div className="ch-img"><img src="/images/choix-offre.webp" alt="" loading="lazy" /></div><h3>Publier une offre</h3><p>Décrivez votre besoin : nous le validons puis le publions.</p></a>
        </div>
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

      <Block id="professionnels" tone="alt" eyebrow="1 · PROFESSIONNELS" title="Des professionnels prêts à vous accompagner." text="Ouvriers, techniciens et ingénieurs contrôlés par notre équipe." href="/professionnels" empty={!pros.length}>{pros.map(p => <ProCard key={p.id} p={p} />)}</Block>
      <Block id="prestataires" tone="" eyebrow="2 · ENTREPRISES PRESTATAIRES" title="Des entreprises pour vos besoins agricoles." text="Conseil, mécanisation, santé animale, transport : des entreprises à votre service." href="/prestataires" empty={!provs.length}>{provs.map(p => <ProviderCard key={p.id} p={p} />)}</Block>
      <Block id="offres" tone="alt" eyebrow="3 · OFFRES D’EMPLOI" title="Les dernières offres validées." text="Des postes à pourvoir dans toutes les régions du Cameroun." href="/offres" empty={!offers.length}>{offers.map(o => <OfferCard key={o.id} o={o} />)}</Block>
    </>
  );
}
