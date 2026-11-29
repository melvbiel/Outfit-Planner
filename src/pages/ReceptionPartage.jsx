import { Navigate, useSearchParams } from 'react-router';
import { extraireLien } from '../api/import.js';

/**
 * Page ouverte par le menu « Partager » d'Android (share_target du manifeste) :
 * récupère le lien partagé et l'envoie à la garde-robe, qui ouvre l'import.
 * Selon les applis, le lien arrive dans `lien` ou au milieu du `texte`.
 */
export default function ReceptionPartage() {
  const [params] = useSearchParams();
  const lien = extraireLien(params.get('lien')) ?? extraireLien(params.get('texte'));
  const titre = params.get('titre')?.trim() || null;
  return <Navigate to="/garde-robe" replace state={lien ? { partage: lien, titrePartage: titre } : null} />;
}
