// Prévisions horaires Open-Meteo (gratuit, sans clé).
// Une seule requête par lieu, gardée en cache 15 minutes : changer de jour ou de plage
// horaire ne refait pas d'appel réseau.

const URL_PREVISIONS = 'https://api.open-meteo.com/v1/forecast';
const DUREE_CACHE_MS = 15 * 60 * 1000;

// 0 = aujourd'hui, NB_JOURS - 1 = dernier jour consultable.
export const NB_JOURS = 7;

const VARIABLES = [
  'temperature_2m',
  'apparent_temperature',
  'precipitation',
  'precipitation_probability',
  'wind_speed_10m',
];

const cache = new Map(); // clé "lat,lon" -> { expireA, promesse }

export function cleLieu({ latitude, longitude }) {
  return `${latitude.toFixed(3)},${longitude.toFixed(3)}`;
}

/**
 * Renvoie { fuseau, heures: Map<"AAAA-MM-JJTHH:00", { temp, ressenti, pluie, probaPluie, vent }> }.
 * Les heures sont dans le fuseau local du lieu (timezone=auto).
 */
export function chargerPrevisions(lieu) {
  const cle = cleLieu(lieu);
  const enCache = cache.get(cle);
  if (enCache && enCache.expireA > Date.now()) return enCache.promesse;

  const params = new URLSearchParams({
    latitude: String(lieu.latitude),
    longitude: String(lieu.longitude),
    hourly: VARIABLES.join(','),
    timezone: 'auto',
    // Un jour de plus que NB_JOURS pour avoir minuit (24h) le dernier jour.
    forecast_days: String(NB_JOURS + 1),
  });

  const promesse = fetch(`${URL_PREVISIONS}?${params}`)
    .then((reponse) => {
      if (!reponse.ok) throw new Error(`Open-Meteo a répondu ${reponse.status}`);
      return reponse.json();
    })
    .then((json) => {
      const h = json.hourly;
      const heures = new Map();
      h.time.forEach((time, i) => {
        heures.set(time, {
          temp: h.temperature_2m[i],
          ressenti: h.apparent_temperature[i],
          pluie: h.precipitation[i],
          probaPluie: h.precipitation_probability[i],
          vent: h.wind_speed_10m[i],
        });
      });
      return { fuseau: json.timezone, premierJour: h.time[0].slice(0, 10), heures };
    })
    .catch((err) => {
      cache.delete(cle); // ne pas garder une erreur en cache
      throw err;
    });

  cache.set(cle, { expireA: Date.now() + DUREE_CACHE_MS, promesse });
  return promesse;
}

/** "2026-11-29" + 2 jours -> "2026-12-01" (sans souci de fuseau ni d'heure d'été). */
export function ajouterJours(dateIso, jours) {
  const [a, m, j] = dateIso.split('-').map(Number);
  return new Date(Date.UTC(a, m - 1, j + jours)).toISOString().slice(0, 10);
}

/** Clé horaire Open-Meteo pour le jour `indexJour` à l'heure `heure` (0 à 24). */
export function cleHeure(premierJour, indexJour, heure) {
  const date = ajouterJours(premierJour, indexJour + Math.floor(heure / 24));
  return `${date}T${String(heure % 24).padStart(2, '0')}:00`;
}
