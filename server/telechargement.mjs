// Téléchargement « sûr » d'une adresse fournie par l'utilisateur.
//
// Le serveur va chercher une URL qu'on lui donne : sans précaution, n'importe qui pourrait lui
// faire lire des adresses internes (localhost, box, réseau de l'hébergeur…). On vérifie donc
// l'adresse IP réellement contactée — y compris après une redirection ou un DNS piégé — et on
// limite la taille, la durée et le nombre de redirections.
import dns from 'node:dns';
import http from 'node:http';
import https from 'node:https';
import net from 'node:net';

const interdites = new net.BlockList();
for (const [reseau, prefixe] of [
  ['0.0.0.0', 8],
  ['10.0.0.0', 8],
  ['100.64.0.0', 10],
  ['127.0.0.0', 8],
  ['169.254.0.0', 16],
  ['172.16.0.0', 12],
  ['192.0.0.0', 24],
  ['192.168.0.0', 16],
  ['198.18.0.0', 15],
  ['224.0.0.0', 3], // multicast et réservé
]) {
  interdites.addSubnet(reseau, prefixe, 'ipv4');
}
for (const [reseau, prefixe] of [
  ['::', 128],
  ['::1', 128],
  ['fc00::', 7], // adresses locales uniques
  ['fe80::', 10], // lien local
  ['ff00::', 8], // multicast
]) {
  interdites.addSubnet(reseau, prefixe, 'ipv6');
}

export function adresseInterdite(ip) {
  const mappee = ip.toLowerCase().match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
  if (mappee) return adresseInterdite(mappee[1]);
  return interdites.check(ip, net.isIPv6(ip) ? 'ipv6' : 'ipv4');
}

export class ErreurTelechargement extends Error {
  constructor(code, message, statut) {
    super(message);
    this.code = code;
    this.statut = statut;
  }
}

// Résolution DNS utilisée par la connexion elle-même : c'est l'IP réellement contactée qui est vérifiée.
function resolutionSure(hote, options, rappel) {
  dns.lookup(hote, { ...options, all: true }, (err, adresses) => {
    if (err) return rappel(err);
    if (adresses.length === 0 || adresses.some((a) => adresseInterdite(a.address))) {
      return rappel(new ErreurTelechargement('ADRESSE_INTERDITE', 'Adresse non autorisée.'));
    }
    if (options.all) rappel(null, adresses);
    else rappel(null, adresses[0].address, adresses[0].family);
  });
}

function verifierUrl(texte) {
  let url;
  try {
    url = new URL(texte);
  } catch {
    throw new ErreurTelechargement('URL_INVALIDE', "Ce lien n'est pas valide.");
  }
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) {
    throw new ErreurTelechargement('URL_INVALIDE', 'Seuls les liens http:// et https:// sont acceptés.');
  }
  // Une IP écrite en clair ne passe pas par la résolution DNS (resolutionSure) : on la vérifie ici.
  const ip = url.hostname.replace(/^\[|\]$/g, '');
  if ((url.port && !['80', '443'].includes(url.port)) || (net.isIP(ip) && adresseInterdite(ip))) {
    throw new ErreurTelechargement('ADRESSE_INTERDITE', 'Adresse non autorisée.');
  }
  return url;
}

const ENTETES = {
  // Beaucoup de boutiques refusent les clients qui ne ressemblent pas à un navigateur.
  'User-Agent':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36 OutfitPlanner/1.0',
  'Accept-Language': 'fr-FR,fr;q=0.9,en;q=0.8',
};

/**
 * Télécharge `adresse` et renvoie { url, type, corps: Buffer }.
 * Options : accept, maxOctets (défaut 3 Mo), delaiMs (défaut 8 s), redirectionsMax (défaut 4).
 */
export function telecharger(adresse, { accept = '*/*', maxOctets = 3e6, delaiMs = 8000, redirectionsMax = 4 } = {}) {
  const url = verifierUrl(adresse);
  const client = url.protocol === 'https:' ? https : http;

  return new Promise((resolve, reject) => {
    const requete = client.get(
      url,
      { lookup: resolutionSure, headers: { ...ENTETES, Accept: accept }, timeout: delaiMs },
      (reponse) => {
        const { statusCode: statut, headers } = reponse;

        if (statut >= 300 && statut < 400 && headers.location) {
          reponse.resume();
          if (redirectionsMax <= 0) {
            return reject(new ErreurTelechargement('TROP_DE_REDIRECTIONS', 'Trop de redirections.'));
          }
          const suivante = new URL(headers.location, url).href;
          return resolve(telecharger(suivante, { accept, maxOctets, delaiMs, redirectionsMax: redirectionsMax - 1 }));
        }
        if (statut !== 200) {
          reponse.resume();
          return reject(new ErreurTelechargement('STATUT', `Le site a répondu ${statut}.`, statut));
        }
        if (Number(headers['content-length']) > maxOctets) {
          reponse.destroy();
          return reject(new ErreurTelechargement('TROP_GROS', 'Le fichier est trop gros.'));
        }

        const morceaux = [];
        let taille = 0;
        reponse.on('data', (morceau) => {
          taille += morceau.length;
          if (taille > maxOctets) {
            reponse.destroy();
            reject(new ErreurTelechargement('TROP_GROS', 'Le fichier est trop gros.'));
          } else {
            morceaux.push(morceau);
          }
        });
        reponse.on('end', () =>
          resolve({ url: url.href, type: headers['content-type'] ?? '', corps: Buffer.concat(morceaux) }),
        );
        reponse.on('error', reject);
      },
    );
    requete.on('timeout', () =>
      requete.destroy(new ErreurTelechargement('DELAI', 'Le site met trop de temps à répondre.')),
    );
    requete.on('error', (err) =>
      reject(err instanceof ErreurTelechargement ? err : new ErreurTelechargement('RESEAU', 'Site injoignable.')),
    );
  });
}
