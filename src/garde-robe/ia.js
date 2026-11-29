// Côté page : envoie les demandes au worker d'IA (ia.worker.js) et attend les réponses.
// Le worker est créé au premier besoin et garde ses modèles chargés pour les photos suivantes.

let worker = null;
let prochainId = 0;
const enAttente = new Map(); // id -> { resolve, reject, onProgression }

function obtenirWorker() {
  if (worker) return worker;
  worker = new Worker(new URL('./ia.worker.js', import.meta.url), { type: 'module' });
  worker.onmessage = ({ data: { id, progression, resultat, erreur } }) => {
    const demande = enAttente.get(id);
    if (!demande) return;
    if (progression !== undefined) return demande.onProgression?.(progression);
    enAttente.delete(id);
    if (erreur) demande.reject(new Error(erreur));
    else demande.resolve(resultat);
  };
  worker.onerror = (event) => {
    // Le worker a planté (mémoire…) : on rejette tout et on en recréera un.
    for (const d of enAttente.values()) d.reject(new Error(event.message || 'Erreur du module d’IA'));
    enAttente.clear();
    worker.terminate();
    worker = null;
  };
  return worker;
}

function demander(action, blob, onProgression) {
  return new Promise((resolve, reject) => {
    const id = ++prochainId;
    enAttente.set(id, { resolve, reject, onProgression });
    obtenirWorker().postMessage({ id, action, blob });
  });
}

/** Enlève le fond : renvoie un PNG transparent. */
export const detourer = (blob, onProgression) => demander('detourer', blob, onProgression);

/** Types les plus probables : [{ type, score }]. */
export const suggererTypes = (blob, { onProgression } = {}) => demander('suggerer', blob, onProgression);
