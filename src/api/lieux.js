// Recherche de villes via l'API de géocodage d'Open-Meteo (gratuite, sans clé).

const URL_GEOCODAGE = 'https://geocoding-api.open-meteo.com/v1/search';

export const LIEU_PAR_DEFAUT = {
  id: 2994160,
  nom: 'Metz',
  region: 'Grand Est',
  pays: 'France',
  latitude: 49.11911,
  longitude: 6.17269,
};

/** Renvoie une liste de lieux { id, nom, region, pays, latitude, longitude }. */
export async function rechercherLieux(texte, { signal } = {}) {
  const params = new URLSearchParams({
    name: texte,
    count: '8',
    language: 'fr',
    format: 'json',
  });
  const reponse = await fetch(`${URL_GEOCODAGE}?${params}`, { signal });
  if (!reponse.ok) throw new Error(`Recherche de lieu impossible (${reponse.status})`);
  const json = await reponse.json();
  return (json.results ?? []).map((r) => ({
    id: r.id,
    nom: r.name,
    region: r.admin1 ?? '',
    pays: r.country ?? '',
    latitude: r.latitude,
    longitude: r.longitude,
  }));
}
