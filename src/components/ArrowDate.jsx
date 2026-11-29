import IconButton from '@mui/material/IconButton';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import ArrowForwardIosIcon from '@mui/icons-material/ArrowForwardIos';
import ArrowBackIosNewIcon from '@mui/icons-material/ArrowBackIosNew';

/** Choix du jour, de 0 (aujourd'hui) à max (dernier jour de prévision). */
export default function ArrowDate({ value, onChange, max }) {
  const date = new Date();
  date.setDate(date.getDate() + value);
  const libelle = date.toLocaleDateString('fr-FR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });

  return (
    <Stack direction="row" alignItems="center" justifyContent="center" spacing={1}>
      <IconButton aria-label="Jour précédent" onClick={() => onChange(value - 1)} disabled={value <= 0}>
        <ArrowBackIosNewIcon />
      </IconButton>
      <Typography variant="h6" component="p" sx={{ width: { xs: 240, sm: 320 }, textAlign: 'center' /* largeur fixe : les flèches ne bougent pas */ }}>
        {value === 0 ? `Aujourd'hui, ${libelle}` : libelle}
      </Typography>
      <IconButton aria-label="Jour suivant" onClick={() => onChange(value + 1)} disabled={value >= max}>
        <ArrowForwardIosIcon />
      </IconButton>
    </Stack>
  );
}
