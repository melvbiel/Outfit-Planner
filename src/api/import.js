// Appel au petit serveur de l'app (server/api.mjs) qui lit la page d'une boutique.

/** Extrait le premier lien d'un texte partagé (« Regarde ce pull https://… »). */
export function extraireLien(texte) {
  return texte?.match(/https?:\/\/[^\s<>"]+/)?.[0] ?? null;
}

/** Renvoie { fichier: Blob, nom } pour le produit à l'adresse donnée. */
export async function importerProduit(texte) {
  const lien = extraireLien(texte);
  if (!lien) throw new Error("Ce n'est pas un lien valide (il doit commencer par http:// ou https://).");

  const reponse = await fetch(`/api/import-produit?url=${encodeURIComponent(lien)}`);
  const json = await reponse.json().catch(() => ({}));
  if (!reponse.ok) throw new Error(json.erreur ?? `Le serveur a répondu ${reponse.status}`);

  const image = await fetch(json.image); // data URL renvoyée par le serveur
  return { fichier: await image.blob(), nom: json.titre ?? '' };
}
