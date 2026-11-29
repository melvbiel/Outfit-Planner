import { LIEU_PAR_DEFAUT } from '../api/lieux.js';

/** Une étape de la journée : un lieu, de `debut` à `fin` heures (0 à 24). */
export function nouvelleEtape(lieu, debut, fin) {
  return { id: crypto.randomUUID(), lieu, debut, fin };
}

export const PLANNING_PAR_DEFAUT = [nouvelleEtape(LIEU_PAR_DEFAUT, 5, 18)];
