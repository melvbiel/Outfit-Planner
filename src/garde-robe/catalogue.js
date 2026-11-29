// Types de pièces et valeur d'isolation par défaut (en clo, l'unité d'isolation thermique des
// vêtements ; ordres de grandeur ISO 9920 / ASHRAE 55). Ce sont des valeurs de départ, ajustées par
// l'épaisseur et modifiables pièce par pièce.
//
// Les catégories suivent les couches : c'est ce qui permettra de composer une tenue
// (une base + éventuellement une couche intermédiaire + éventuellement une veste).
//
// `en` : nom anglais, utilisé par la reconnaissance automatique du type sur photo
// (scripts/encoder-types.mjs). Si tu ajoutes un type, relance `npm run encoder-types`.

export const CATEGORIES = [
  { id: 'haut', libelle: 'Hauts', couche: 'base' },
  { id: 'intermediaire', libelle: 'Couches intermédiaires', couche: 'intermediaire' },
  { id: 'veste', libelle: 'Vestes et manteaux', couche: 'exterieure' },
  { id: 'bas', libelle: 'Bas', couche: 'bas' },
  { id: 'accessoire', libelle: 'Accessoires', couche: 'accessoire' },
];

export const TYPES = [
  { id: 'debardeur', en: 'tank top', libelle: 'Débardeur', categorie: 'haut', clo: 0.06 },
  { id: 'tshirt', en: 't-shirt', libelle: 'T-shirt', categorie: 'haut', clo: 0.09 },
  { id: 'tshirt-ml', en: 'long sleeve t-shirt', libelle: 'T-shirt manches longues', categorie: 'haut', clo: 0.14 },
  { id: 'polo', en: 'polo shirt', libelle: 'Polo', categorie: 'haut', clo: 0.17 },
  { id: 'henley', en: 'henley shirt', libelle: 'Henley', categorie: 'haut', clo: 0.15 },
  { id: 'chemise', en: 'button-up shirt', libelle: 'Chemise', categorie: 'haut', clo: 0.2 },

  { id: 'pull', en: 'knit sweater', libelle: 'Pull', categorie: 'intermediaire', clo: 0.36 },
  { id: 'sweat', en: 'crewneck sweatshirt', libelle: 'Sweat', categorie: 'intermediaire', clo: 0.34 },
  { id: 'hoodie', en: 'hoodie', libelle: 'Hoodie', categorie: 'intermediaire', clo: 0.35 },
  { id: 'gilet', en: 'cardigan', libelle: 'Gilet', categorie: 'intermediaire', clo: 0.4 },
  { id: 'polaire', en: 'fleece jacket', libelle: 'Polaire', categorie: 'intermediaire', clo: 0.35 },

  { id: 'coupe-vent', en: 'windbreaker', libelle: 'Coupe-vent', categorie: 'veste', clo: 0.25, impermeable: true },
  { id: 'impermeable', en: 'raincoat', libelle: 'Imperméable', categorie: 'veste', clo: 0.3, impermeable: true },
  { id: 'veste', en: 'jacket', libelle: 'Veste', categorie: 'veste', clo: 0.5 },
  { id: 'veste-cuir', en: 'leather jacket', libelle: 'Veste en cuir', categorie: 'veste', clo: 0.45 },
  { id: 'manteau', en: 'wool coat', libelle: 'Manteau', categorie: 'veste', clo: 0.7 },
  { id: 'doudoune', en: 'puffer down jacket', libelle: 'Doudoune', categorie: 'veste', clo: 0.9 },

  { id: 'short', en: 'shorts', libelle: 'Short', categorie: 'bas', clo: 0.08 },
  { id: 'jupe', en: 'skirt', libelle: 'Jupe', categorie: 'bas', clo: 0.14 },
  { id: 'jogging', en: 'sweatpants', libelle: 'Jogging', categorie: 'bas', clo: 0.22 },
  { id: 'pantalon', en: 'trousers', libelle: 'Pantalon', categorie: 'bas', clo: 0.25 },
  { id: 'cargo', en: 'cargo pants', libelle: 'Cargo', categorie: 'bas', clo: 0.28 },
  { id: 'velours', en: 'corduroy pants', libelle: 'Pantalon en velours', categorie: 'bas', clo: 0.32 },
  { id: 'jean', en: 'jeans', libelle: 'Jean', categorie: 'bas', clo: 0.3 },

  { id: 'bonnet', en: 'beanie hat', libelle: 'Bonnet', categorie: 'accessoire', clo: 0.03 },
  { id: 'echarpe', en: 'scarf', libelle: 'Écharpe', categorie: 'accessoire', clo: 0.05 },
  { id: 'gants', en: 'gloves', libelle: 'Gants', categorie: 'accessoire', clo: 0.05 },
  { id: 'parapluie', en: 'umbrella', libelle: 'Parapluie', categorie: 'accessoire', clo: 0, impermeable: true },
];

export const EPAISSEURS = [
  { id: 'fine', libelle: 'Fine', facteur: 0.75 },
  { id: 'normale', libelle: 'Normale', facteur: 1 },
  { id: 'epaisse', libelle: 'Épaisse', facteur: 1.3 },
];

export const typeParId = (id) => TYPES.find((t) => t.id === id);

/** Valeur clo calculée à partir du type et de l'épaisseur. */
export function cloCalcule(typeId, epaisseurId) {
  const type = typeParId(typeId);
  const epaisseur = EPAISSEURS.find((e) => e.id === epaisseurId) ?? EPAISSEURS[1];
  return type ? Math.round(type.clo * epaisseur.facteur * 100) / 100 : 0;
}

/** Pièce complète à partir de quelques champs (type obligatoire). */
export function nouvellePiece({ type, epaisseur = 'normale', ...champs }) {
  const t = typeParId(type);
  return {
    id: crypto.randomUUID(),
    nom: '',
    couleur: '',
    impermeable: Boolean(t.impermeable),
    photoVersion: null,
    creeLe: new Date().toISOString(),
    ...champs,
    type,
    categorie: t.categorie,
    epaisseur,
    clo: cloCalcule(type, epaisseur),
    cloManuel: false,
  };
}
