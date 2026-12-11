-- Agrojobers v2 : exemples de lancement pour que le catalogue ne soit pas vide.
-- Tout est marqué is_demo = true. Aucune note ni mention « vérifié » inventée.
-- Les remplacer par de vrais dossiers dès que possible :
--   delete from public.professionals where is_demo;
--   delete from public.providers where is_demo;
--   delete from public.job_offers where is_demo;
-- Les numéros ci-dessous sont factices (jamais affichés publiquement).

insert into public.professionals (full_name, job_title, level, skills, city, region, experience_years, bio, phone, status, is_demo) values
('Nadia Ndzié', 'Ouvrière agricole', 'ouvrier', '{maraîchage,récolte}', 'Yaoundé', 'Centre', 4, 'Expérience en maraîchage et en récolte, disponible rapidement.', '+237 600 000 001', 'approved', true),
('Grace Foka', 'Technicienne d’élevage', 'technicien', '{aviculture,gestion de ferme}', 'Douala', 'Littoral', 6, 'Suivi sanitaire et gestion quotidienne de fermes avicoles.', '+237 600 000 002', 'approved', true),
('Joseph Kamga', 'Ingénieur agronome', 'ingenieur', '{cacao,conseil agricole}', 'Bafoussam', 'Ouest', 9, 'Accompagnement de plantations de cacao et formation des producteurs.', '+237 600 000 003', 'approved', true),
('Estelle Mbarga', 'Technicienne en cultures vivrières', 'technicien', '{cultures vivrières,qualité}', 'Limbé', 'Sud-Ouest', 5, 'Suivi des cultures vivrières et contrôle qualité des récoltes.', '+237 600 000 004', 'approved', true),
('Brice Momo', 'Analyste de la chaîne de valeur', 'ingenieur', '{données,chaîne de valeur}', 'Yaoundé', 'Centre', 3, 'Analyse des coûts et des circuits de commercialisation agricoles.', '+237 600 000 005', 'approved', true),
('Paul Nkeng', 'Conducteur d’engins agricoles', 'ouvrier', '{mécanisation,entretien}', 'Bertoua', 'Est', 7, 'Conduite et entretien de tracteurs et d’engins de plantation.', '+237 600 000 006', 'approved', true);

insert into public.providers (company_name, services, city, region, description, contact_name, phone, status, is_demo) values
('AgroConseil Cameroun', '{conseil agricole,formation}', 'Yaoundé', 'Centre', 'Cabinet de conseil et de formation pour exploitations agricoles.', 'Contact démo', '+237 600 000 101', 'approved', true),
('Ferme Services Littoral', '{travaux agricoles,mécanisation}', 'Douala', 'Littoral', 'Location d’engins et travaux de préparation des sols.', 'Contact démo', '+237 600 000 102', 'approved', true),
('Vétagro Ouest', '{santé animale,approvisionnement}', 'Bafoussam', 'Ouest', 'Soins vétérinaires et fourniture d’intrants pour élevages.', 'Contact démo', '+237 600 000 103', 'approved', true),
('LogiRécolte', '{transport,conditionnement}', 'Douala', 'Littoral', 'Transport et conditionnement de produits frais.', 'Contact démo', '+237 600 000 104', 'approved', true);

insert into public.job_offers (title, wanted_level, description, city, region, employer_name, employer_phone, status, is_demo) values
('Chef d’équipe maraîchage', 'technicien', 'Encadrement d’une équipe de 10 personnes sur une exploitation maraîchère.', 'Yaoundé', 'Centre', 'Exploitation maraîchère (démo)', '+237 600 000 201', 'approved', true),
('Technicien avicole', 'technicien', 'Suivi quotidien d’un élevage de poulets de chair.', 'Douala', 'Littoral', 'Ferme avicole (démo)', '+237 600 000 202', 'approved', true),
('Ouvriers de récolte cacao', 'ouvrier', 'Récolte saisonnière dans une plantation de cacao.', 'Mbalmayo', 'Centre', 'Plantation de cacao (démo)', '+237 600 000 203', 'approved', true),
('Ingénieur agronome conseil', 'ingenieur', 'Appui technique à plusieurs producteurs partenaires.', 'Bafoussam', 'Ouest', 'Coopérative agricole (démo)', '+237 600 000 204', 'approved', true),
('Opérateur de transformation', 'ouvrier', 'Poste en unité de transformation de produits agricoles.', 'Douala', 'Littoral', 'Unité de transformation (démo)', '+237 600 000 205', 'approved', true);
