# Agrojobers v2

Next.js + Supabase, hébergé sur Vercel. Tout est géré par l'administrateur : pas de compte, pas d'e-mail.

## Mise en place
1. Supabase > SQL Editor : lancer `supabase/0000_reset_old_schema.sql`, puis `0001_schema.sql`, puis `0002_seed_demo.sql`.
2. Supabase > Authentication > Users : garder votre compte, puis lancer le dernier ordre (commentaire) de `0001_schema.sql` pour le déclarer administrateur.
3. Vercel > Settings > Environment Variables : ajouter les variables de `.env.example`
   (NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY, NEXT_PUBLIC_ADMIN_WHATSAPP).
4. Vercel > Settings > Build & Development : Framework Preset = Next.js.
5. Déposer ce dossier dans le dépôt GitHub (remplace les anciens fichiers). Vercel redéploie seul.
6. Administration : `/admin`.

## Pages
- `/` catalogue public (profils, prestataires, offres validés). « Contacter » ouvre WhatsApp vers l'équipe.
- `/rejoindre` formulaire unique (professionnel, prestataire, employeur).
- `/admin` validation, refus, suppression, suivi des demandes, suppression des exemples.
