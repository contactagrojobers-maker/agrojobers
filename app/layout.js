import './globals.css';
import { DM_Sans, Playfair_Display } from 'next/font/google';

const sans = DM_Sans({ subsets: ['latin'], variable: '--f-sans', display: 'swap' });
const serif = Playfair_Display({ subsets: ['latin'], variable: '--f-serif', display: 'swap' });

export const metadata = {
  metadataBase: new URL('https://agrojobers.vercel.app'),
  openGraph: { images: ['/og.jpg'], type: 'website', locale: 'fr_CM', siteName: 'Agrojobers' },
  title: 'Agrojobers | Emploi agricole au Cameroun',
  description: 'Connecter les professionnels, les prestataires et les employeurs de l’agro au Cameroun.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="fr">
      <body className={`${sans.variable} ${serif.variable}`}>{children}</body>
    </html>
  );
}
