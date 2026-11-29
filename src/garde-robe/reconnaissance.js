// Suggestion du type de vêtement à partir de la photo, dans le navigateur (gratuit, hors ligne
// une fois le modèle en cache). Le modèle compare l'image aux descriptions de chaque type,
// encodées à l'avance par scripts/encoder-types.mjs.
import { DTYPE_VISION, MODELE_RECONNAISSANCE } from './reconnaissance-config.js';

let chargement = null;

function charger(onProgression) {
  chargement ??= (async () => {
    const [{ AutoProcessor, RawImage, SiglipVisionModel }, encodage] = await Promise.all([
      import('@huggingface/transformers'),
      import('./types-encodes.json'),
    ]);
    const fichiers = new Map();
    const progress_callback = (e) => {
      if (e.status !== 'progress' || !e.total) return;
      fichiers.set(e.file, [e.loaded, e.total]);
      const [c, t] = [...fichiers.values()].reduce(([a, b], [x, y]) => [a + x, b + y], [0, 0]);
      onProgression?.(c / t);
    };
    const [processor, modele] = await Promise.all([
      AutoProcessor.from_pretrained(MODELE_RECONNAISSANCE, { progress_callback }),
      SiglipVisionModel.from_pretrained(MODELE_RECONNAISSANCE, { dtype: DTYPE_VISION, progress_callback }),
    ]);
    const types = Object.entries(encodage.default.types);
    return { processor, modele, RawImage, types };
  })().catch((err) => {
    chargement = null; // permettre un nouvel essai
    throw err;
  });
  return chargement;
}

/**
 * Renvoie les types les plus probables, du plus au moins probable : [{ type, score }].
 * `image` : un Blob (de préférence le vêtement détouré sur fond blanc).
 */
export async function suggererTypes(image, { nombre = 3, onProgression } = {}) {
  const { processor, modele, RawImage, types } = await charger(onProgression);
  const entrees = await processor(await RawImage.fromBlob(image));
  const { image_embeds } = await modele(entrees);
  const vecteur = image_embeds.normalize(2, -1).tolist()[0];

  const scores = types.map(([type, texte]) => ({
    type,
    score: texte.reduce((s, v, i) => s + v * vecteur[i], 0),
  }));
  scores.sort((a, b) => b.score - a.score);
  return scores.slice(0, nombre);
}
