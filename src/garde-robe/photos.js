// Les photos sont stockées dans IndexedDB (des centaines de Mo possibles) plutôt que dans le
// localStorage (~5 Mo en tout). La liste des pièces, elle, reste dans le localStorage.
import { useEffect, useState } from 'react';
import { createStore, del, get, set } from 'idb-keyval';

const store = createStore('outfit-planner', 'photos');

export const enregistrerPhoto = (id, blob) => set(id, blob, store);
export const supprimerPhoto = (id) => del(id, store);
export const lirePhoto = (id) => get(id, store);

/** URL affichable de la photo d'une pièce (null s'il n'y en a pas). `version` force le rechargement. */
export function usePhoto(id, version) {
  const [url, setUrl] = useState(null);
  useEffect(() => {
    if (!version) return undefined;
    let annule = false;
    let objetUrl = null;
    lirePhoto(id).then((blob) => {
      if (annule || !blob) return;
      objetUrl = URL.createObjectURL(blob);
      setUrl(objetUrl);
    });
    return () => {
      annule = true;
      if (objetUrl) URL.revokeObjectURL(objetUrl);
      setUrl(null);
    };
  }, [id, version]);
  return url;
}
