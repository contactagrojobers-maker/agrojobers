export const TASK_TYPES = ['Défrichage', 'Sarclage / désherbage', 'Nettoyage de parcelle', 'Plantation / semis', 'Récolte', 'Traitement phytosanitaire', 'Clôture / construction', 'Transport / manutention', 'Autre'];

// Image illustrative d'une tâche ponctuelle selon son type (null = aucune image dédiée).
const TASK_IMAGES = {
  'Défrichage': 'defrichage', 'Sarclage / désherbage': 'sarclage', 'Nettoyage de parcelle': 'nettoyage', 'Plantation / semis': 'plantation',
  'Récolte': 'recolte', 'Traitement phytosanitaire': 'traitement', 'Clôture / construction': 'cloture', 'Transport / manutention': 'transport',
};
export const taskImage = type => (TASK_IMAGES[type] ? `/images/tache-${TASK_IMAGES[type]}.webp` : null);
