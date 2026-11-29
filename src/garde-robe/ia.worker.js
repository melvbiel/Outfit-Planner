// Worker : les modèles d'IA tournent ici, hors du fil de l'interface, pour qu'elle reste fluide
// pendant les 5 à 15 secondes de calcul. Protocole : voir ia.js.
import { detourer } from './detourage.js';
import { suggererTypes } from './reconnaissance.js';

const ACTIONS = {
  detourer: (blob, progression) => detourer(blob, progression),
  suggerer: (blob, progression) => suggererTypes(blob, { onProgression: progression }),
};

self.onmessage = async ({ data: { id, action, blob } }) => {
  const progression = (fraction) => self.postMessage({ id, progression: fraction });
  try {
    self.postMessage({ id, resultat: await ACTIONS[action](blob, progression) });
  } catch (err) {
    self.postMessage({ id, erreur: err?.message ?? String(err) });
  }
};
