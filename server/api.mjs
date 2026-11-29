// API de l'app : une seule route, GET /api/import-produit?url=…
// Lit la page d'un produit (balises Open Graph, Twitter, JSON-LD) et renvoie son nom et sa photo.
// Utilisée par le serveur de dev Vite (vite.config.js) et par le serveur de production (index.mjs).
import { ErreurTelechargement, telecharger } from './telechargement.mjs';

const MAX_PAR_MINUTE = 20; // par adresse IP, pour éviter qu'on se serve du serveur comme d'un robot
const requetesRecentes = new Map(); // ip -> [horodatages]

function tropDeRequetes(ip) {
  const maintenant = Date.now();
  const recentes = (requetesRecentes.get(ip) ?? []).filter((t) => maintenant - t < 60_000);
  recentes.push(maintenant);
  requetesRecentes.set(ip, recentes);
  if (requetesRecentes.size > 10_000) requetesRecentes.clear(); // borne la mémoire
  return recentes.length > MAX_PAR_MINUTE;
}

const ENTITES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
function decoderEntites(texte) {
  return texte.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (tout, e) => {
    if (e[0] === '#') return String.fromCodePoint(e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : Number(e.slice(1)));
    return ENTITES[e.toLowerCase()] ?? tout;
  });
}

function attributs(balise) {
  const resultat = {};
  for (const [, nom, guillemets, apostrophes, nu] of balise.matchAll(
    /([a-zA-Z_:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g,
  )) {
    resultat[nom.toLowerCase()] = decoderEntites(guillemets ?? apostrophes ?? nu ?? '');
  }
  return resultat;
}

function imageJsonLd(html) {
  for (const [, contenu] of html.matchAll(/<script[^>]+application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      const pile = [JSON.parse(contenu)];
      while (pile.length) {
        const noeud = pile.pop();
        if (Array.isArray(noeud)) pile.push(...noeud);
        else if (noeud && typeof noeud === 'object') {
          const type = [].concat(noeud['@type'] ?? []);
          if (type.includes('Product') && noeud.image) {
            const image = [].concat(noeud.image)[0];
            return { image: typeof image === 'string' ? image : image?.url, titre: noeud.name };
          }
          if (noeud['@graph']) pile.push(noeud['@graph']);
        }
      }
    } catch {
      // JSON-LD mal formé : on passe au suivant
    }
  }
  return {};
}

/** Extrait { titre, image } d'une page produit. */
export function analyserPage(html, urlPage) {
  const metas = {};
  for (const [balise] of html.matchAll(/<meta\b[^>]*>/gi)) {
    const a = attributs(balise);
    const cle = (a.property ?? a.name ?? a.itemprop ?? '').toLowerCase();
    if (cle && a.content && !(cle in metas)) metas[cle] = a.content;
  }
  const lienImage = [...html.matchAll(/<link\b[^>]*>/gi)]
    .map(([b]) => attributs(b))
    .find((a) => a.rel?.toLowerCase() === 'image_src')?.href;
  const jsonLd = imageJsonLd(html);
  const titreBalise = html.match(/<title[^>]*>([^<]*)<\/title>/i)?.[1];

  const image =
    metas['og:image:secure_url'] ??
    metas['og:image'] ??
    metas['og:image:url'] ??
    metas['twitter:image'] ??
    metas['twitter:image:src'] ??
    jsonLd.image ??
    lienImage ??
    metas.image;
  const titre = metas['og:title'] ?? jsonLd.titre ?? metas['twitter:title'] ?? (titreBalise && decoderEntites(titreBalise));

  return {
    titre: titre?.trim().slice(0, 120) || null,
    image: image ? new URL(image, urlPage).href : null,
  };
}

const estImage = (type) => /^image\/(jpeg|png|webp|gif|avif)/i.test(type);

async function importerProduit(lien) {
  const page = await telecharger(lien, { accept: 'text/html,application/xhtml+xml,image/*;q=0.8' });

  // Lien direct vers une image (« Copier l'adresse de l'image »).
  if (estImage(page.type)) return { titre: null, image: page };

  if (!/html/i.test(page.type)) {
    throw new ErreurTelechargement('PAS_UNE_PAGE', "Ce lien ne mène ni à une page produit, ni à une image.");
  }
  const { titre, image } = analyserPage(page.corps.toString('utf8'), page.url);
  if (!image) {
    throw new ErreurTelechargement(
      'PAS_D_IMAGE',
      "Aucune photo de produit trouvée sur cette page. Enregistre l'image et ajoute-la comme photo.",
    );
  }
  const fichier = await telecharger(image, { accept: 'image/avif,image/webp,image/jpeg,image/png,image/*', maxOctets: 8e6 });
  if (!estImage(fichier.type)) {
    throw new ErreurTelechargement('PAS_D_IMAGE', "La photo du produit n'est pas dans un format lisible.");
  }
  return { titre, image: fichier };
}

function repondre(res, statut, corps) {
  res.statusCode = statut;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(corps));
}

const STATUTS = { URL_INVALIDE: 400, ADRESSE_INTERDITE: 400, PAS_UNE_PAGE: 422, PAS_D_IMAGE: 422, TROP_GROS: 413 };

/** Gère une requête /api/… ; renvoie false si la route n'existe pas. */
export async function gererApi(req, res) {
  const url = new URL(req.url, 'http://localhost');
  if (url.pathname !== '/api/import-produit') return false;
  if (req.method !== 'GET') {
    repondre(res, 405, { erreur: 'Méthode non autorisée.' });
    return true;
  }
  if (tropDeRequetes(req.socket.remoteAddress ?? '?')) {
    repondre(res, 429, { erreur: 'Trop de demandes, réessaie dans une minute.' });
    return true;
  }

  const lien = url.searchParams.get('url');
  if (!lien) {
    repondre(res, 400, { erreur: 'Paramètre « url » manquant.' });
    return true;
  }
  try {
    const { titre, image } = await importerProduit(lien);
    const type = image.type.split(';')[0].trim();
    repondre(res, 200, { titre, source: image.url, image: `data:${type};base64,${image.corps.toString('base64')}` });
  } catch (err) {
    if (err instanceof ErreurTelechargement) {
      const bloque = err.statut === 401 || err.statut === 403;
      repondre(res, STATUTS[err.code] ?? 502, {
        erreur: bloque
          ? "La boutique bloque les accès automatiques. Enregistre l'image du produit et ajoute-la comme photo."
          : err.message,
      });
    } else {
      console.error(err);
      repondre(res, 500, { erreur: 'Erreur inattendue du serveur.' });
    }
  }
  return true;
}
