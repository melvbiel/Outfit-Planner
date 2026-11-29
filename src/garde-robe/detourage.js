// Détourage (suppression du fond) avec @imgly/background-removal — exécuté dans ia.worker.js.
// Le modèle (~80 Mo) est téléchargé au premier usage depuis le CDN d'IMG.LY puis gardé en cache.
// Licence AGPL : libre pour un projet perso, contraignante pour une app commerciale.

/** Renvoie un PNG transparent. `onProgression(fraction)` pendant le téléchargement du modèle. */
export async function detourer(blob, onProgression) {
  const { removeBackground } = await import('@imgly/background-removal');
  const enCours = new Map();
  return removeBackground(blob, {
    output: { format: 'image/png' },
    progress: (cle, courant, total) => {
      if (!cle.startsWith('fetch:') || !total) return;
      enCours.set(cle, [courant, total]);
      const [c, t] = [...enCours.values()].reduce(([a, b], [x, y]) => [a + x, b + y], [0, 0]);
      onProgression?.(c / t);
    },
  });
}
