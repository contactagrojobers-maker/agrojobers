# Agrojobers

Plateforme de mise en relation entre employeurs, professionnels et prestataires agricoles au Cameroun.

## Mise en ligne Vercel + GitHub

1. Créez un dépôt GitHub vide nommé `agrojobers`.
2. Initialisez puis publiez ce dossier :
   ```powershell
   git init
   git add .
   git commit -m "Initial Agrojobers platform"
   git branch -M main
   git remote add origin https://github.com/VOTRE_COMPTE/agrojobers.git
   git push -u origin main
   ```
3. Dans Vercel, choisissez **Add New → Project**, importez le dépôt GitHub et conservez le preset **Other**. Aucune commande de build n’est nécessaire pour cette version statique.
4. Ajoutez votre nom de domaine, puis remplacez `https://www.agrojobers.cm` dans `sitemap.xml` si votre domaine final diffère.

## Connexion Supabase

1. Créez un projet Supabase dans la région la plus proche de vos utilisateurs.
2. Dans **SQL Editor**, exécutez `supabase/migrations/0001_initial_schema.sql`.
3. Créez deux buckets Storage : `avatars` (public uniquement pour avatars validés) et `documents` (privé).
4. Ajoutez les variables de `.env.example` dans Vercel. Ne publiez jamais la clé `SUPABASE_SERVICE_ROLE_KEY` dans le navigateur.
5. Branchez ensuite le front-end aux API Supabase et aux liens temporaires (signed URLs) pour les CV et diplômes.

## Sécurité avant production

- Mettre en place Supabase Auth (e-mail + mot de passe / OTP) et un rôle administrateur côté base.
- Ne jamais faire confiance aux protections JavaScript côté navigateur pour les accès Premium.
- Générer les liens de CV uniquement côté serveur après contrôle de l’abonnement Premium.
- Ajouter la validation anti-spam (Turnstile) aux formulaires publics.
- Ajouter un paiement Mobile Money via une fonction serveur sécurisée et des webhooks vérifiés.
