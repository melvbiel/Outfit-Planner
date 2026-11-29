import { useState } from 'react';
import Alert from '@mui/material/Alert';
import LinearProgress from '@mui/material/LinearProgress';
import Stack from '@mui/material/Stack';
import ArrowDate from '../components/ArrowDate.jsx';
import CommentSHabiller from '../components/CommentSHabiller.jsx';
import GraphMeteo from '../components/GraphMeteo.jsx';
import PlanningJournee from '../components/PlanningJournee.jsx';
import ResumeMeteo from '../components/ResumeMeteo.jsx';
import { NB_JOURS } from '../api/meteo.js';
import { useGardeRobe } from '../garde-robe/useGardeRobe.js';
import { useJourneeMeteo } from '../hooks/useJourneeMeteo.js';
import { useLocalStorage } from '../hooks/useLocalStorage.js';
import { PLANNING_PAR_DEFAUT } from '../utils/etapes.js';

export default function Meteo() {
  // Le planning est gardé d'une visite à l'autre : c'est souvent la même journée type.
  const [etapes, setEtapes] = useLocalStorage('outfit-planner:planning:v1', PLANNING_PAR_DEFAUT);
  const [indexJour, setIndexJour] = useState(0);
  const { lignes, chevauchement, chargement, erreur } = useJourneeMeteo(etapes, indexJour);
  const [pieces] = useGardeRobe();

  return (
    <Stack spacing={3}>
      <ArrowDate value={indexJour} onChange={setIndexJour} max={NB_JOURS - 1} />
      <PlanningJournee etapes={etapes} onChange={setEtapes} chevauchement={chevauchement} />

      {erreur && <Alert severity="error">Impossible de charger la météo : {erreur.message}</Alert>}
      <LinearProgress sx={{ visibility: chargement ? 'visible' : 'hidden' }} />

      <ResumeMeteo lignes={lignes} />
      <GraphMeteo lignes={lignes} />
      <CommentSHabiller lignes={lignes} pieces={pieces} />
    </Stack>
  );
}
