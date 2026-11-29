import { useEffect, useMemo, useState } from 'react';
import { chargerPrevisions, cleHeure, cleLieu } from '../api/meteo.js';

const VIDE = { temp: null, ressenti: null, pluie: null, probaPluie: null, vent: null };

/** Étapes qui ont un lieu, triées par heure de début. */
function etapesValides(etapes) {
  return etapes.filter((e) => e.lieu).sort((a, b) => a.debut - b.debut);
}

/** L'étape qui couvre l'heure h : [debut, fin[, ou sa dernière heure s'il n'y a pas d'étape après. */
function etapeA(valides, h) {
  return valides.find((e) => h >= e.debut && h < e.fin) ?? valides.find((e) => h === e.fin) ?? null;
}

/**
 * Météo heure par heure d'une journée découpée en étapes ({ id, lieu, debut, fin }).
 * Chaque heure prend la météo du lieu où l'on se trouve à ce moment-là.
 */
export function useJourneeMeteo(etapes, indexJour) {
  const [etat, setEtat] = useState({ chargement: false, erreur: null, previsions: new Map() });

  // Lieux distincts, sérialisés pour ne relancer les requêtes que s'ils changent vraiment.
  const lieuxJson = useMemo(() => {
    const parCle = new Map();
    for (const e of etapes) if (e.lieu) parCle.set(cleLieu(e.lieu), e.lieu);
    return JSON.stringify([...parCle.values()]);
  }, [etapes]);

  useEffect(() => {
    const lieux = JSON.parse(lieuxJson);
    let annule = false; // ignore les réponses arrivées après un changement de lieu
    setEtat((e) => ({ ...e, chargement: true, erreur: null }));
    Promise.all(lieux.map((l) => chargerPrevisions(l).then((p) => [cleLieu(l), p])))
      .then((paires) => {
        if (!annule) setEtat({ chargement: false, erreur: null, previsions: new Map(paires) });
      })
      .catch((err) => {
        if (!annule) setEtat((e) => ({ ...e, chargement: false, erreur: err }));
      });
    return () => {
      annule = true;
    };
  }, [lieuxJson]);

  const resultat = useMemo(() => {
    const valides = etapesValides(etapes);
    const chevauchement = valides.some((e, i) => i > 0 && valides[i - 1].fin > e.debut);
    if (valides.length === 0) return { lignes: [], chevauchement };

    const debut = Math.min(...valides.map((e) => e.debut));
    const fin = Math.max(...valides.map((e) => e.fin));
    const lignes = [];
    for (let h = debut; h <= fin; h++) {
      const etape = etapeA(valides, h);
      const prev = etape && etat.previsions.get(cleLieu(etape.lieu));
      const point = prev?.heures.get(cleHeure(prev.premierJour, indexJour, h));
      lignes.push({ heure: h, etape, ...VIDE, ...point });
    }
    return { lignes, chevauchement };
  }, [etapes, indexJour, etat.previsions]);

  return { ...resultat, chargement: etat.chargement, erreur: etat.erreur };
}

/** Min / max / cumul sur un ensemble d'heures (null si aucune donnée). */
export function resumer(lignes) {
  const ok = lignes.filter((l) => l.temp != null);
  if (ok.length === 0) return null;
  const val = (cle) => ok.map((l) => l[cle] ?? 0);
  return {
    tempMin: Math.min(...val('temp')),
    tempMax: Math.max(...val('temp')),
    ressentiMin: Math.min(...val('ressenti')),
    ressentiMax: Math.max(...val('ressenti')),
    pluieTotale: val('pluie').reduce((a, b) => a + b, 0),
    probaPluieMax: Math.max(...val('probaPluie')),
    ventMax: Math.max(...val('vent')),
  };
}
