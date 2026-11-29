// Outils canvas pour préparer les photos de vêtements.

/** Décode une image (Blob/File). Échoue sur les formats non lus par le navigateur (HEIC…). */
export async function decoderImage(blob) {
  try {
    return await createImageBitmap(blob);
  } catch {
    throw new Error("Ce format d'image n'est pas lisible par le navigateur (HEIC ?). Essaie en JPEG ou PNG.");
  }
}

function canvas(largeur, hauteur) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(largeur));
  c.height = Math.max(1, Math.round(hauteur));
  return c;
}

function versBlob(c, type, qualite) {
  return new Promise((resolve, reject) =>
    c.toBlob((b) => (b ? resolve(b) : reject(new Error('Conversion de l’image impossible'))), type, qualite),
  );
}

/** Réduit une image pour qu'elle tienne dans `tailleMax` (sans agrandir). */
export async function reduire(image, tailleMax) {
  const ratio = Math.min(1, tailleMax / Math.max(image.width, image.height));
  const c = canvas(image.width * ratio, image.height * ratio);
  c.getContext('2d').drawImage(image, 0, 0, c.width, c.height);
  return c;
}

/**
 * Recadre sur la partie non transparente (le vêtement détouré) avec une marge,
 * pour que toutes les vignettes aient le même cadrage.
 */
export function recadrerSurContenu(source, marge = 0.06) {
  const { width, height } = source;
  const pixels = source.getContext('2d').getImageData(0, 0, width, height).data;
  let x0 = width;
  let y0 = height;
  let x1 = -1;
  let y1 = -1;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (pixels[(y * width + x) * 4 + 3] > 16) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
    }
  }
  if (x1 < 0) return source; // tout est transparent : on ne touche à rien
  const m = Math.round(Math.max(x1 - x0, y1 - y0) * marge);
  const l = x1 - x0 + 1 + 2 * m;
  const h = y1 - y0 + 1 + 2 * m;
  const c = canvas(l, h);
  c.getContext('2d').drawImage(source, x0 - m, y0 - m, l, h, 0, 0, l, h);
  return c;
}

/** Vignette WebP (garde la transparence) — ~10 à 40 Ko. */
export function vignetteWebp(source, qualite = 0.82) {
  return versBlob(source, 'image/webp', qualite);
}

/** Copie JPEG sur fond blanc (pour la reconnaissance, qui n'aime pas la transparence). */
export function surFondBlanc(source, qualite = 0.9) {
  const c = canvas(source.width, source.height);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.drawImage(source, 0, 0);
  return versBlob(c, 'image/jpeg', qualite);
}
