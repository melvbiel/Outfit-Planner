// Pré-calcule l'encodage texte de chaque type de vêtement pour la reconnaissance sur photo.
//
// La reconnaissance compare l'image à une phrase par type (« a photo of a hoodie »…). Encoder ces
// phrases demande la moitié « texte » du modèle (~100 Mo) : on le fait une fois ici, et le navigateur
// ne télécharge que la moitié « vision ». À relancer si tu modifies les types du catalogue :
//
//   npm run encoder-types
//
// Sous Windows, si le chemin du projet est long, donne un dossier de cache court :
//   $env:HF_CACHE = "$env:TEMP\hfc"; npm run encoder-types
import fs from 'node:fs';
import { AutoTokenizer, SiglipTextModel, env } from '@huggingface/transformers';
import { TYPES } from '../src/garde-robe/catalogue.js';
import { MODELE_RECONNAISSANCE } from '../src/garde-robe/reconnaissance-config.js';

if (process.env.HF_CACHE) env.cacheDir = process.env.HF_CACHE;

// Plusieurs formulations par type, moyennées : plus robuste qu'une seule phrase.
const MODELES_PHRASE = ['a photo of a {}', 'a {} on a plain background', 'product photo of a {}'];

const tokenizer = await AutoTokenizer.from_pretrained(MODELE_RECONNAISSANCE);
const modele = await SiglipTextModel.from_pretrained(MODELE_RECONNAISSANCE, { dtype: 'fp32' });

const types = {};
for (const type of TYPES) {
  const phrases = MODELES_PHRASE.map((m) => m.replace('{}', type.en));
  const entrees = tokenizer(phrases, { padding: 'max_length', max_length: 64, truncation: true });
  const { text_embeds } = await modele(entrees);
  const vecteurs = text_embeds.normalize(2, -1).tolist();
  const moyenne = vecteurs[0].map((_, i) => vecteurs.reduce((s, v) => s + v[i], 0) / vecteurs.length);
  const norme = Math.hypot(...moyenne);
  types[type.id] = moyenne.map((v) => Math.round((v / norme) * 1e5) / 1e5);
}

const sortie = new URL('../src/garde-robe/types-encodes.json', import.meta.url);
fs.writeFileSync(sortie, JSON.stringify({ modele: MODELE_RECONNAISSANCE, types }));
console.log(`${Object.keys(types).length} types encodés -> ${sortie.pathname}`);
