# Outfit Planner

Application web qui affiche la météo de ta journée, **lieu par lieu**, et (à terme) te propose une tenue
adaptée à partir de ta propre garde-robe. Installable sur téléphone (PWA).

## Fonctionnalités

- **Météo de la journée** : découpe ta journée en étapes (ex. Metz 7h–9h, Foetz 9h–18h, Nancy 18h–23h).
  Chaque heure prend la météo du lieu où tu es : température, ressenti, pluie, vent. Résumé global et par
  étape, sur les 7 prochains jours. Le planning est gardé d'une visite à l'autre.
- **Comment s'habiller** : sous la météo, 3 tenues tirées de ta garde-robe. L'isolation totale vise le
  ressenti le plus froid de la journée ; l'app indique quand retirer la veste, gère la pluie (veste
  imperméable ou parapluie), ajoute bonnet/écharpe/gants par grand froid et évite les associations de
  couleurs ratées. Logique dans `src/garde-robe/recommandation.js` (cibles à ajuster dans `CIBLES`).
- **Garde-robe** (une démo de 17 pièces est chargée au premier lancement) :
  - **photo** : le fond est enlevé, la photo recadrée, la couleur détectée et le type de vêtement deviné
    (suggestions à confirmer) — tout se fait **dans le navigateur, gratuitement** ;
  - **import depuis un lien** : colle le lien d'une page produit (ou, sur Android avec l'app installée,
    « Partager » depuis le site de la boutique) : la photo et le nom du produit sont récupérés ;
  - **basiques** : ajout en un clic des pièces courantes (t-shirt blanc, jean brut…) ;
  - chaque pièce a une valeur d'isolation en clo (type × épaisseur, modifiable).

## Démarrer

Prérequis : Node.js LTS.

```powershell
npm install
npm run dev
```

L'API d'import est branchée sur le serveur de dev : une seule commande suffit.

**Production** (app compilée + API sur le même serveur, port 3000 ou `PORT`) :

```powershell
npm run build
npm start
```

Le service worker (installation, hors ligne) n'est actif qu'en production. Le partage depuis
Android demande que l'app soit installée et servie en HTTPS.

## Où sont les données

| Donnée                      | Stockage                                  |
| --------------------------- | ----------------------------------------- |
| Planning, liste des pièces  | `localStorage` du navigateur              |
| Photos (vignettes WebP)     | IndexedDB du navigateur                   |
| Modèles d'IA                | cache du navigateur, téléchargés au premier usage |

Rien n'est envoyé à un service payant. Les photos ne quittent pas l'appareil ; seul l'import par lien
passe par le serveur de l'app, qui lit la page de la boutique.

## IA dans le navigateur

| Rôle                 | Modèle                                         | Taille (1re fois) | Licence    |
| -------------------- | ---------------------------------------------- | ----------------- | ---------- |
| Détourage            | `@imgly/background-removal` (ISNet)            | ~80 Mo            | **AGPL**   |
| Reconnaissance       | `Marqo/marqo-fashionSigLIP` (partie vision)    | ~51 Mo            | Apache 2.0 |

- Les deux tournent dans un Web Worker (`src/garde-robe/ia.worker.js`) : l'interface reste fluide.
- Compter 10 à 15 s par photo sur un ordinateur, plus sur un téléphone d'entrée de gamme.
- La partie « texte » du modèle de reconnaissance n'est pas téléchargée : les descriptions des types
  sont encodées à l'avance dans `src/garde-robe/types-encodes.json`. **Si tu ajoutes ou renommes un
  type** dans `catalogue.js`, relance :

  ```powershell
  $env:HF_CACHE = "$env:TEMP\hfc"; npm run encoder-types
  ```

- La licence AGPL du détourage est sans problème pour un projet perso ou d'école ; pour une app
  commerciale, il faudrait une licence IMG.LY ou un autre modèle.

## Import par lien : sécurité et limites

Le serveur va chercher une adresse donnée par l'utilisateur. `server/telechargement.mjs` refuse les
adresses internes (localhost, réseau privé, métadonnées cloud), y compris via une redirection, un DNS
piégé ou une IP écrite en clair. Il limite aussi la taille, le délai et le nombre de requêtes par minute.

Certaines boutiques bloquent les accès automatiques ou n'affichent leurs produits qu'en JavaScript :
dans ce cas, enregistre l'image du produit et ajoute-la comme photo.

## Organisation du code

| Dossier           | Contenu                                                                       |
| ----------------- | ----------------------------------------------------------------------------- |
| `src/api/`        | Open-Meteo (prévisions, recherche de villes) et appel à l'import par lien      |
| `src/hooks/`      | `useJourneeMeteo` (météo heure par heure selon les étapes), `useLocalStorage`  |
| `src/components/` | Navigation, choix du jour, éditeur d'étapes, graphe ECharts, résumé            |
| `src/garde-robe/` | Catalogue (types, clo, couleurs, basiques), traitement photo, IA, formulaires  |
| `src/pages/`      | Météo, Garde-robe, réception d'un partage                                     |
| `server/`         | API d'import (`api.mjs`), téléchargement sécurisé, serveur de production       |
| `scripts/`        | Encodage des types pour la reconnaissance, génération des icônes              |
| `public/`         | Manifeste PWA, service worker, icônes                                         |

Données météo : [Open-Meteo](https://open-meteo.com/) — gratuit pour un usage non commercial
(moins de 10 000 appels par jour).
