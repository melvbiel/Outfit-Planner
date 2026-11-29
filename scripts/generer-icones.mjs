// Génère les icônes de l'app (PNG + SVG) dans public/, sans dépendance : un t-shirt blanc et un
// soleil sur fond bleu. Le dessin reste dans la « zone sûre » (cercle de 80 %) pour que l'icône
// puisse être recadrée en rond par Android (icône « maskable »).
//   node scripts/generer-icones.mjs
import fs from 'node:fs';
import zlib from 'node:zlib';

const FOND = [25, 118, 210];
const BLANC = [255, 255, 255];
const SOLEIL = [255, 202, 40];

// Coordonnées entre 0 et 1.
const TSHIRT = [
  [0.42, 0.27], [0.3, 0.3], [0.19, 0.43], [0.27, 0.5], [0.33, 0.45], [0.33, 0.76],
  [0.67, 0.76], [0.67, 0.45], [0.73, 0.5], [0.81, 0.43], [0.7, 0.3], [0.58, 0.27],
  [0.555, 0.3], [0.5, 0.315], [0.445, 0.3],
];
const CENTRE_SOLEIL = [0.7, 0.2];
const RAYON_SOLEIL = 0.055;

function dansPolygone(x, y, poly) {
  let dedans = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) dedans = !dedans;
  }
  return dedans;
}

function couleurEn(x, y) {
  if (Math.hypot(x - CENTRE_SOLEIL[0], y - CENTRE_SOLEIL[1]) < RAYON_SOLEIL) return SOLEIL;
  if (dansPolygone(x, y, TSHIRT)) return BLANC;
  return FOND;
}

const CRC = new Uint32Array(256).map((_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c;
});
function crc32(octets) {
  let c = 0xffffffff;
  for (const o of octets) c = CRC[(c ^ o) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function bloc(type, donnees) {
  const longueur = Buffer.alloc(4);
  longueur.writeUInt32BE(donnees.length);
  const typeEtDonnees = Buffer.concat([Buffer.from(type), donnees]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(typeEtDonnees));
  return Buffer.concat([longueur, typeEtDonnees, crc]);
}

function png(taille) {
  const SUR = 4; // suréchantillonnage 4×4 pour des bords lisses
  const lignes = Buffer.alloc(taille * (taille * 3 + 1));
  for (let py = 0; py < taille; py++) {
    lignes[py * (taille * 3 + 1)] = 0; // filtre « aucun »
    for (let px = 0; px < taille; px++) {
      const somme = [0, 0, 0];
      for (let sy = 0; sy < SUR; sy++) {
        for (let sx = 0; sx < SUR; sx++) {
          const c = couleurEn((px + (sx + 0.5) / SUR) / taille, (py + (sy + 0.5) / SUR) / taille);
          somme[0] += c[0];
          somme[1] += c[1];
          somme[2] += c[2];
        }
      }
      const i = py * (taille * 3 + 1) + 1 + px * 3;
      for (let k = 0; k < 3; k++) lignes[i + k] = Math.round(somme[k] / (SUR * SUR));
    }
  }
  const entete = Buffer.alloc(13);
  entete.writeUInt32BE(taille, 0);
  entete.writeUInt32BE(taille, 4);
  entete.set([8, 2, 0, 0, 0], 8); // 8 bits, RVB
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    bloc('IHDR', entete),
    bloc('IDAT', zlib.deflateSync(lignes, { level: 9 })),
    bloc('IEND', Buffer.alloc(0)),
  ]);
}

const hex = (c) => `#${c.map((v) => v.toString(16).padStart(2, '0')).join('')}`;
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
  <rect width="100" height="100" rx="22" fill="${hex(FOND)}"/>
  <polygon fill="#fff" points="${TSHIRT.map(([x, y]) => `${x * 100},${y * 100}`).join(' ')}"/>
  <circle cx="${CENTRE_SOLEIL[0] * 100}" cy="${CENTRE_SOLEIL[1] * 100}" r="${RAYON_SOLEIL * 100}" fill="${hex(SOLEIL)}"/>
</svg>
`;

const dossier = new URL('../public/', import.meta.url);
for (const [nom, taille] of [['icon-192.png', 192], ['icon-512.png', 512], ['apple-touch-icon.png', 180]]) {
  fs.writeFileSync(new URL(nom, dossier), png(taille));
}
fs.writeFileSync(new URL('icon.svg', dossier), svg);
console.log('Icônes générées dans public/');
