// Couleurs nommées et détection de la couleur dominante d'une photo.

export const COULEURS = [
  { id: 'noir', libelle: 'Noir', hex: '#1f1f1f' },
  { id: 'anthracite', libelle: 'Anthracite', hex: '#474a4f' },
  { id: 'gris', libelle: 'Gris', hex: '#9e9e9e' },
  { id: 'blanc', libelle: 'Blanc', hex: '#f4f4f2' },
  { id: 'ecru', libelle: 'Écru', hex: '#ece3cf' },
  { id: 'beige', libelle: 'Beige', hex: '#cdb994' },
  { id: 'camel', libelle: 'Camel', hex: '#b08850' },
  { id: 'marron', libelle: 'Marron', hex: '#6b4a2b' },
  { id: 'kaki', libelle: 'Kaki', hex: '#6b6b3a' },
  { id: 'vert', libelle: 'Vert', hex: '#3f8f4a' },
  { id: 'marine', libelle: 'Bleu marine', hex: '#1f2a44' },
  { id: 'jean', libelle: 'Bleu jean', hex: '#4f6d94' },
  { id: 'bleu', libelle: 'Bleu', hex: '#3366cc' },
  { id: 'bleu-clair', libelle: 'Bleu clair', hex: '#8fb3e0' },
  { id: 'bordeaux', libelle: 'Bordeaux', hex: '#6d1b2b' },
  { id: 'rouge', libelle: 'Rouge', hex: '#c62828' },
  { id: 'rose', libelle: 'Rose', hex: '#e891b0' },
  { id: 'orange', libelle: 'Orange', hex: '#ef7d32' },
  { id: 'jaune', libelle: 'Jaune', hex: '#f2c94c' },
  { id: 'violet', libelle: 'Violet', hex: '#7b4fa0' },
];

export const couleurParId = (id) => COULEURS.find((c) => c.id === id);

const hexVersRgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

// Distance dans l'espace CIELAB : plus proche de la perception humaine que le RGB brut.
function rgbVersLab([r, g, b]) {
  const lin = (c) => {
    const v = c / 255;
    return v > 0.04045 ? ((v + 0.055) / 1.055) ** 2.4 : v / 12.92;
  };
  const [R, G, B] = [lin(r), lin(g), lin(b)];
  const f = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const x = f((R * 0.4124 + G * 0.3576 + B * 0.1805) / 0.95047);
  const y = f(R * 0.2126 + G * 0.7152 + B * 0.0722);
  const z = f((R * 0.0193 + G * 0.1192 + B * 0.9505) / 1.08883);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}

const LABS = COULEURS.map((c) => rgbVersLab(hexVersRgb(c.hex)));

export function couleurLaPlusProche(rgb) {
  const lab = rgbVersLab(rgb);
  let meilleure = 0;
  let distanceMin = Infinity;
  LABS.forEach((l, i) => {
    const d = (l[0] - lab[0]) ** 2 + (l[1] - lab[1]) ** 2 + (l[2] - lab[2]) ** 2;
    if (d < distanceMin) {
      distanceMin = d;
      meilleure = i;
    }
  });
  return COULEURS[meilleure];
}

/**
 * Couleur dominante d'un canvas. Sur une photo détourée, seuls les pixels du vêtement comptent ;
 * sur une photo avec fond, on regarde le centre de l'image.
 */
export function couleurDominante(source) {
  const { width, height } = source;
  const pixels = source.getContext('2d').getImageData(0, 0, width, height).data;

  let transparents = 0;
  for (let i = 3; i < pixels.length; i += 16) if (pixels[i] < 128) transparents++;
  const detouree = transparents > pixels.length / 16 / 20; // plus de 5 % de transparence

  const [x0, x1, y0, y1] = detouree
    ? [0, width, 0, height]
    : [width / 4, (3 * width) / 4, height / 4, (3 * height) / 4].map(Math.round);

  // Regroupe les pixels par teinte proche (4 bits par canal) et garde le groupe le plus peuplé.
  const groupes = new Map();
  for (let y = y0; y < y1; y += 2) {
    for (let x = x0; x < x1; x += 2) {
      const i = (y * width + x) * 4;
      if (pixels[i + 3] < 200) continue;
      const cle = ((pixels[i] >> 4) << 8) | ((pixels[i + 1] >> 4) << 4) | (pixels[i + 2] >> 4);
      const g = groupes.get(cle) ?? { n: 0, r: 0, v: 0, b: 0 };
      g.n++;
      g.r += pixels[i];
      g.v += pixels[i + 1];
      g.b += pixels[i + 2];
      groupes.set(cle, g);
    }
  }
  let meilleur = null;
  for (const g of groupes.values()) if (!meilleur || g.n > meilleur.n) meilleur = g;
  if (!meilleur) return null;
  return couleurLaPlusProche([meilleur.r / meilleur.n, meilleur.v / meilleur.n, meilleur.b / meilleur.n]);
}
