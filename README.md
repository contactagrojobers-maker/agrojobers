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
2. Dans **SQL Editor**, exécutez d’abord `supabase/migrations/0001_initial_schema.sql`, puis `supabase/migrations/0002_registration_and_storage_security.sql`, `supabase/migrations/0003_admin_access.sql` et enfin `supabase/migrations/0004_offer_notifications.sql`.
3. Les deux buckets Storage sont créés et sécurisés par la seconde migration : `avatars` et `documents` restent privés. Les photos des profils validés deviennent lisibles dans le catalogue, jamais les CV ni les diplômes.
4. Dans Vercel, ajoutez `SUPABASE_URL` et `SUPABASE_ANON_KEY` aux environnements Production, Preview et Development. Elles sont servies à l’application par `/api/public-config.js`; la clé anon est conçue pour être utilisée côté navigateur avec les règles RLS.
5. Dans Supabase, ouvrez **Authentication → URL Configuration** et ajoutez votre URL Vercel dans **Site URL** et **Redirect URLs** (par exemple `https://votre-projet.vercel.app/connexion.html`). Sans cela, les e-mails de confirmation ne pourront pas revenir vers le site.
6. Créez votre premier compte, puis attribuez-lui le rôle administrateur depuis SQL Editor :
   ```sql
   update public.profiles
   set roles = array_append(roles, 'admin'::public.account_role)
   where id = (select id from auth.users where email = 'votre-email@exemple.com');
   ```

## Sécurité avant production

- Mettre en place Turnstile avant une campagne publique pour limiter les inscriptions automatiques.
- Ne jamais faire confiance aux protections JavaScript côté navigateur pour les accès Premium.
- Générer les liens de CV uniquement côté serveur après contrôle de l’abonnement Premium.
- Ajouter la validation anti-spam (Turnstile) aux formulaires publics.
- Ajouter un paiement Mobile Money via une fonction serveur sécurisée et des webhooks vérifiés.
