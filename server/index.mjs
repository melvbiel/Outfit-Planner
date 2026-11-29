// Serveur de production : sert l'app compilée (dist/) et l'API, sur la même origine.
//   npm run build && npm start      ->  http://localhost:3000
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { gererApi } from './api.mjs';

const DIST = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../dist');
const PORT = Number(process.env.PORT) || 3000;

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.wasm': 'application/wasm',
};

function servirFichier(req, res) {
  const chemin = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
  let fichier = path.join(DIST, path.normalize(chemin));
  if (fichier !== DIST && !fichier.startsWith(DIST + path.sep)) {
    res.statusCode = 403;
    return res.end();
  }
  // Application à une seule page : toute adresse inconnue renvoie index.html (le routeur s'en charge).
  if (!fs.existsSync(fichier) || fs.statSync(fichier).isDirectory()) fichier = path.join(DIST, 'index.html');

  const ext = path.extname(fichier);
  res.setHeader('Content-Type', TYPES[ext] ?? 'application/octet-stream');
  // Les fichiers de assets/ ont un nom qui change à chaque build : cache long. Le reste : toujours revalider.
  res.setHeader('Cache-Control', fichier.includes(`${path.sep}assets${path.sep}`) ? 'public, max-age=31536000, immutable' : 'no-cache');
  fs.createReadStream(fichier).pipe(res);
}

http
  .createServer(async (req, res) => {
    if (req.url.startsWith('/api/')) {
      if (!(await gererApi(req, res))) {
        res.statusCode = 404;
        res.end();
      }
      return;
    }
    servirFichier(req, res);
  })
  .listen(PORT, () => console.log(`Outfit Planner sur http://localhost:${PORT}`));
