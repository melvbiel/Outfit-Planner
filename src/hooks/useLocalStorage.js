import { useCallback, useRef, useState } from 'react';

// `valeurInitiale` peut être une fonction, appelée seulement si rien n'est encore enregistré.
function lire(cle, valeurInitiale) {
  const initiale = () => (typeof valeurInitiale === 'function' ? valeurInitiale() : valeurInitiale);
  try {
    const brut = localStorage.getItem(cle);
    return brut === null ? initiale() : JSON.parse(brut);
  } catch {
    return initiale();
  }
}

/**
 * Comme useState, mais la valeur est gardée dans le localStorage.
 * `enregistrer` renvoie false si l'écriture a échoué (stockage plein, navigation privée…) :
 * dans ce cas la valeur n'est pas modifiée et `erreur` est renseignée.
 */
export function useLocalStorage(cle, valeurInitiale) {
  const [valeur, setValeur] = useState(() => lire(cle, valeurInitiale));
  const [erreur, setErreur] = useState(null);
  const courante = useRef(valeur);

  const enregistrer = useCallback(
    (miseAJour) => {
      const suivante = typeof miseAJour === 'function' ? miseAJour(courante.current) : miseAJour;
      try {
        localStorage.setItem(cle, JSON.stringify(suivante));
      } catch (err) {
        setErreur(err);
        return false;
      }
      courante.current = suivante;
      setValeur(suivante);
      setErreur(null);
      return true;
    },
    [cle],
  );

  return [valeur, enregistrer, erreur];
}
