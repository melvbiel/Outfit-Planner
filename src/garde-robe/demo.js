// Garde-robe de démonstration : chargée au premier lancement (rien encore enregistré) pour
// pouvoir tester l'app tout de suite. Sans photos : on peut en ajouter via « Modifier ».
import { nouvellePiece } from './catalogue.js';

const PIECES_DEMO = [
  // Hauts
  { nom: 'Chemise Oxford blanche', type: 'chemise', couleur: 'blanc' },
  { nom: 'Chemise en jean', type: 'chemise', couleur: 'jean' },
  { nom: 'Chemise en flanelle à carreaux', type: 'chemise', couleur: 'bordeaux', epaisseur: 'epaisse' },
  { nom: 'T-shirt blanc', type: 'tshirt', couleur: 'blanc' },
  { nom: 'T-shirt noir', type: 'tshirt', couleur: 'noir' },
  { nom: 'T-shirt gris chiné', type: 'tshirt', couleur: 'gris' },
  { nom: 'Henley écru', type: 'henley', couleur: 'ecru' },
  { nom: 'Henley marine', type: 'henley', couleur: 'marine', epaisseur: 'fine' },

  // Couches intermédiaires
  { nom: 'Pull marin col rond', type: 'pull', couleur: 'marine' },
  { nom: 'Pull en laine épais', type: 'pull', couleur: 'gris', epaisseur: 'epaisse' },
  { nom: 'Col roulé fin', type: 'pull', couleur: 'noir', epaisseur: 'fine' },

  // Vestes et manteaux
  { nom: 'Veste en cuir', type: 'veste-cuir', couleur: 'noir' },
  { nom: 'Manteau en laine', type: 'manteau', couleur: 'camel' },

  // Bas
  { nom: 'Velours côtelé marron', type: 'velours', couleur: 'marron' },
  { nom: 'Velours fin beige', type: 'velours', couleur: 'beige', epaisseur: 'fine' },
  { nom: 'Jean brut', type: 'jean', couleur: 'jean' },
  { nom: 'Jean noir', type: 'jean', couleur: 'noir' },
];

// Identifiants fixes : la démo est identique quelle que soit la page qui la crée en premier.
export const creerGardeRobeDemo = () =>
  PIECES_DEMO.map((p, i) => nouvellePiece({ ...p, id: `demo-${i + 1}`, creeLe: '2026-01-01T00:00:00.000Z' }));
