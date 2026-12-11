import './globals.css';

export const metadata = {
  title: 'Agrojobers | Emploi agricole au Cameroun',
  description: 'Connecter les professionnels, les prestataires et les employeurs de l’agro au Cameroun.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="fr">
      <body>
        <header>
          <b>agrojobers</b>
          <a href="/">Accueil</a>
          <a className="btn sm" href="/rejoindre">S’inscrire / publier</a>
        </header>
        <main>{children}</main>
        <footer>Agrojobers · Plateforme de l’emploi agricole au Cameroun</footer>
      </body>
    </html>
  );
}
