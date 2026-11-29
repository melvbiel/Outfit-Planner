import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
import Paper from '@mui/material/Paper';
import Slider from '@mui/material/Slider';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import AddIcon from '@mui/icons-material/Add';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import RechercheLieu from './RechercheLieu.jsx';
import { nouvelleEtape } from '../utils/etapes.js';

const MARQUES = [0, 6, 12, 18, 24].map((h) => ({ value: h, label: `${h}h` }));

/** Liste éditable des étapes de la journée : où je suis, de quelle heure à quelle heure. */
export default function PlanningJournee({ etapes, onChange, chevauchement }) {
  const modifier = (id, champs) => onChange(etapes.map((e) => (e.id === id ? { ...e, ...champs } : e)));

  const ajouter = () => {
    const derniere = etapes.reduce((a, b) => (b.fin > a.fin ? b : a), etapes[0]);
    const debut = Math.min(derniere?.fin ?? 8, 23);
    onChange([...etapes, nouvelleEtape(derniere?.lieu ?? null, debut, Math.min(debut + 4, 24))]);
  };

  return (
    <Stack spacing={2}>
      <Typography variant="h5" component="h2">
        Ma journée
      </Typography>

      {etapes.map((etape, i) => (
        <Paper key={etape.id} variant="outlined" sx={{ p: 2 }}>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems={{ sm: 'center' }}>
            <Typography sx={{ fontWeight: 600, minWidth: 24 }}>{i + 1}.</Typography>
            <RechercheLieu value={etape.lieu} onChange={(lieu) => modifier(etape.id, { lieu })} />
            <Box sx={{ flex: 2, px: 1 }}>
              <Typography variant="body2" color="text.secondary">
                De {etape.debut}h à {etape.fin}h
              </Typography>
              <Slider
                getAriaLabel={() => `Plage horaire de l'étape ${i + 1}`}
                getAriaValueText={(h) => `${h} heures`}
                value={[etape.debut, etape.fin]}
                onChange={(_, [debut, fin]) => {
                  if (fin > debut) modifier(etape.id, { debut, fin });
                }}
                valueLabelDisplay="auto"
                valueLabelFormat={(h) => `${h}h`}
                marks={MARQUES}
                min={0}
                max={24}
                disableSwap
              />
            </Box>
            <IconButton
              aria-label={`Supprimer l'étape ${i + 1}`}
              onClick={() => onChange(etapes.filter((e) => e.id !== etape.id))}
              disabled={etapes.length === 1}
            >
              <DeleteOutlineIcon />
            </IconButton>
          </Stack>
        </Paper>
      ))}

      {chevauchement && (
        <Alert severity="warning">
          Des étapes se chevauchent : sur les heures en commun, c'est l'étape qui commence le plus tôt qui
          compte.
        </Alert>
      )}

      <Box>
        <Button variant="outlined" startIcon={<AddIcon />} onClick={ajouter}>
          Ajouter une étape
        </Button>
      </Box>
    </Stack>
  );
}
