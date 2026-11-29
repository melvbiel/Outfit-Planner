// Chaîne de traitement d'une photo de vêtement, entièrement dans le navigateur (gratuit) :
// détourage -> recadrage -> vignette, couleur dominante, suggestion de type.
//
// Les modèles d'IA tournent dans un worker (ia.js) et ne sont chargés qu'à la première photo ;
// le recadrage et la couleur, rapides, se font ici.
import { decoderImage, recadrerSurContenu, reduire, surFondBlanc, vignetteWebp } from '../utils/image.js';
import { couleurDominante } from './couleurs.js';
import { detourer } from './ia.js';

const TAILLE_TRAVAIL = 1024; // le détourage n'a pas besoin de la photo 12 Mpx du téléphone
const TAILLE_VIGNETTE = 480;

/**
 * Prépare une photo. Renvoie { vignette (Blob WebP), detouree, erreurDetourage, couleur, pourReconnaissance }.
 * Si le détourage échoue (vieux navigateur, hors ligne…), on garde la photo telle quelle.
 */
export async function preparerPhoto(fichier, { detourage = true, onEtape } = {}) {
  const image = await decoderImage(fichier);
  const travail = await reduire(image, TAILLE_TRAVAIL);
  image.close?.();

  let source = travail;
  let detouree = false;
  let erreurDetourage = null;
  if (detourage) {
    try {
      onEtape?.({ etape: 'detourage', progression: null });
      const png = await detourer(await vignetteWebp(travail, 0.95), (p) =>
        onEtape?.({ etape: 'telechargement', progression: p }),
      );
      onEtape?.({ etape: 'detourage', progression: null });
      source = recadrerSurContenu(await reduire(await decoderImage(png), TAILLE_TRAVAIL));
      detouree = true;
    } catch (err) {
      console.error('Détourage impossible :', err);
      erreurDetourage = 'Détourage impossible, la photo est gardée telle quelle.';
    }
  }

  const finale = await reduire(source, TAILLE_VIGNETTE);
  return {
    vignette: await vignetteWebp(finale),
    detouree,
    erreurDetourage,
    couleur: couleurDominante(finale),
    // Copie sur fond blanc pour la reconnaissance du type (voir reconnaissance.js).
    pourReconnaissance: await surFondBlanc(finale),
  };
}
