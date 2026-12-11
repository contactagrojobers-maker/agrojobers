'use client';
import { useState } from 'react';
import { TASK_TYPES } from '../lib/tasks.js';

// Champs communs pour publier une annonce : emploi (contrat) ou tâche ponctuelle.
export default function OfferFields() {
  const [kind, setKind] = useState('job');
  const task = kind === 'task';
  return (
    <>
      <label>Type d’annonce
        <select name="offer_kind" value={kind} onChange={e => setKind(e.target.value)}>
          <option value="job">Offre d’emploi (contrat)</option>
          <option value="task">Tâche ponctuelle (défrichage, sarclage, nettoyage…)</option>
        </select>
      </label>
      <label>{task ? 'Intitulé de la tâche' : 'Intitulé du poste'}<input name="title" required placeholder={task ? 'Ex. Défrichage de 2 hectares à Mbalmayo' : ''} /></label>
      {task
        ? <label>Type de tâche<select name="task_type">{TASK_TYPES.map(t => <option key={t}>{t}</option>)}</select></label>
        : <>
            <label>Niveau<select name="wanted_level"><option value="ouvrier">Ouvrier</option><option value="technicien">Technicien</option><option value="ingenieur">Ingénieur</option><option value="autre">Autre</option></select></label>
            <label>Type de contrat<select name="contract_type"><option value="">Non précisé</option><option>CDI</option><option>CDD</option><option>Saisonnier</option><option>Stage</option><option>Prestation</option></select></label>
          </>}
      <label>{task ? 'Budget en FCFA (facultatif)' : 'Salaire en FCFA (facultatif)'}<input name="salary" maxLength="80" placeholder="Ex. 60000 ou 60000 - 80000" /></label>
      <label>{task ? 'Date souhaitée (facultatif)' : 'Date limite de candidature (facultatif)'}<input name="deadline" type="date" /></label>
    </>
  );
}
