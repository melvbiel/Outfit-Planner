// Recommandation de tenues selon la météo de la journée.
//
// Principe :
//   1. On calcule l'isolation (clo) nécessaire pour le ressenti le plus froid de la journée.
//   2. On essaie toutes les combinaisons de la garde-robe : haut + bas, avec ou sans couche
//      intermédiaire, avec ou sans veste.
//   3. Score : écart à la cible (être trop léger est plus pénalisé que trop couvert), tenue encore
//      trop chaude au moment le plus doux même sans la veste, pluie sans protection, couleurs.
//   4. On garde les 3 meilleures, en évitant de proposer trois fois les mêmes pièces.
//
// Les cibles sont des ordres de grandeur pour quelqu'un qui marche dehors ; elles seront à
// ajuster avec tes retours (« j'ai eu froid / trop chaud »).

// Ressenti (°C) -> isolation totale conseillée (clo), sous-vêtements et chaussures compris.
const CIBLES = [
  [-10, 2.2],
  [-5, 1.9],
  [0, 1.6],
  [5, 1.3],
  [10, 1.0],
  [15, 0.75],
  [20, 0.5],
  [25, 0.3],
];

// Sous-vêtements, chaussettes, chaussures : comptés d'office.
export const CLO_BASE = 0.15;

const SEUIL_IDEAL = 0.15;
const GROS_FROID = 3; // °C ressenti : bonnet, écharpe, gants si on en a

function interpoler(x, points) {
  if (x <= points[0][0]) return points[0][1];
  for (let i = 1; i < points.length; i++) {
    const [x1, y1] = points[i];
    if (x <= x1) {
      const [x0, y0] = points[i - 1];
      return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
    }
  }
  return points.at(-1)[1];
}

/** Isolation conseillée pour un ressenti donné. */
export const cloCible = (ressenti) => interpoler(ressenti, CIBLES);

/** Ressenti pour lequel une isolation donnée est adaptée (inverse de cloCible). */
export const ressentiPour = (clo) =>
  interpoler(-clo, CIBLES.map(([t, c]) => [-c, t]).sort((a, b) => a[0] - b[0]));

// Couleurs qui vont avec tout ; les autres sont « vives » : une seule par tenue.
const NEUTRES = new Set(['noir', 'anthracite', 'gris', 'blanc', 'ecru', 'beige', 'camel', 'marron', 'kaki', 'marine', 'jean']);

function penaliteCouleurs(pieces) {
  let penalite = 0;
  const vives = pieces.filter((p) => p?.couleur && !NEUTRES.has(p.couleur));
  penalite += Math.max(0, vives.length - 1) * 0.25;
  // Jean sur jean (chemise en jean + jean) : pas interdit, mais rarement le premier choix.
  const [haut, bas] = pieces;
  if (haut?.couleur === 'jean' && bas?.couleur === 'jean') penalite += 0.2;
  return penalite;
}

const sommeClo = (pieces) => pieces.reduce((s, p) => s + (p?.clo ?? 0), 0);

/**
 * Propose les tenues les plus adaptées.
 * meteo : { ressentiMin, ressentiMax, pluie (booléen) }
 * Renvoie [{ haut, intermediaire, veste, bas, accessoires, clo, cible, ecart, verdict, scoreBrut }].
 */
export function recommander(pieces, meteo, nombre = 3) {
  const par = (categorie) => pieces.filter((p) => p.categorie === categorie);
  const hauts = par('haut');
  const bas = par('bas');
  if (hauts.length === 0 || bas.length === 0) return [];

  const cible = cloCible(meteo.ressentiMin);
  const cibleDoux = cloCible(meteo.ressentiMax);

  // Accessoires choisis selon la météo (les mêmes pour toutes les tenues).
  const accessoires = [];
  if (meteo.ressentiMin <= GROS_FROID) {
    for (const type of ['bonnet', 'echarpe', 'gants']) {
      const a = pieces.find((p) => p.type === type);
      if (a) accessoires.push(a);
    }
  }
  const parapluie = pieces.find((p) => p.type === 'parapluie');

  const candidates = [];
  for (const haut of hauts) {
    for (const b of bas) {
      for (const intermediaire of [null, ...par('intermediaire')]) {
        for (const veste of [null, ...par('veste')]) {
          const portees = [haut, b, intermediaire, veste].filter(Boolean);
          const clo = CLO_BASE + sommeClo(portees) + sommeClo(accessoires);
          const ecart = clo - cible; // < 0 : trop léger

          let score = ecart < 0 ? -ecart * 1.5 : ecart;
          // Au moment le plus doux, même sans la veste, on aurait trop chaud.
          const sansVeste = clo - (veste?.clo ?? 0) - sommeClo(accessoires);
          if (sansVeste > cibleDoux + SEUIL_IDEAL) score += (sansVeste - cibleDoux) * 0.5;
          // Pluie : une veste imperméable, sinon un parapluie.
          const protegeePluie = Boolean(veste?.impermeable) || Boolean(parapluie);
          if (meteo.pluie && !protegeePluie) score += 0.3;
          score += penaliteCouleurs([haut, b, intermediaire, veste]);

          candidates.push({ haut, bas: b, intermediaire, veste, clo, ecart, score });
        }
      }
    }
  }

  // Sélection avec diversité : une pièce déjà proposée coûte un peu plus à chaque nouvelle tenue.
  const choisies = [];
  const dejaVues = new Map(); // id -> nombre d'apparitions
  while (choisies.length < nombre && candidates.length > 0) {
    let meilleure = null;
    let meilleurScore = Infinity;
    for (const c of candidates) {
      const repetitions = [c.haut, c.bas, c.intermediaire, c.veste]
        .filter(Boolean)
        .reduce((s, p) => s + (dejaVues.get(p.id) ?? 0), 0);
      const s = c.score + repetitions * 0.2;
      if (s < meilleurScore) {
        meilleurScore = s;
        meilleure = c;
      }
    }
    candidates.splice(candidates.indexOf(meilleure), 1);
    for (const p of [meilleure.haut, meilleure.bas, meilleure.intermediaire, meilleure.veste].filter(Boolean)) {
      dejaVues.set(p.id, (dejaVues.get(p.id) ?? 0) + 1);
    }
    choisies.push(meilleure);
  }

  return choisies.map((c) => ({
    ...c,
    accessoires: [...accessoires, ...(meteo.pluie && !c.veste?.impermeable && parapluie ? [parapluie] : [])],
    cible,
    verdict:
      Math.abs(c.ecart) <= SEUIL_IDEAL ? 'ideal' : c.ecart < -0.4 ? 'trop-leger' : c.ecart < 0 ? 'leger' : 'chaud',
  }));
}

/**
 * Plus longue plage horaire où la veste devient inutile (ressenti assez doux) :
 * { debut, fin, seuil } ou { debut: null, seuil } si on la garde toute la journée. null sans veste.
 * lignes : météo heure par heure [{ heure, ressenti }].
 */
export function plageSansVeste(tenue, lignes) {
  if (!tenue.veste) return null;
  const cloSans = tenue.clo - tenue.veste.clo - sommeClo(tenue.accessoires);
  const seuil = ressentiPour(cloSans);

  let meilleure = null;
  let courante = null;
  for (const l of lignes) {
    if (l.ressenti != null && l.ressenti >= seuil) {
      courante = courante ? { ...courante, fin: l.heure } : { debut: l.heure, fin: l.heure };
      if (!meilleure || courante.fin - courante.debut > meilleure.fin - meilleure.debut) meilleure = courante;
    } else {
      courante = null;
    }
  }
  return { debut: meilleure?.debut ?? null, fin: meilleure?.fin ?? null, seuil };
}
