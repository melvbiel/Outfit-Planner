import { useMemo } from 'react';
import { Link as RouterLink } from 'react-router';
import Avatar from '@mui/material/Avatar';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Chip from '@mui/material/Chip';
import Link from '@mui/material/Link';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import CheckroomIcon from '@mui/icons-material/Checkroom';
import UmbrellaIcon from '@mui/icons-material/Umbrella';
import WbSunnyOutlinedIcon from '@mui/icons-material/WbSunnyOutlined';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import { typeParId } from '../garde-robe/catalogue.js';
import { couleurParId } from '../garde-robe/couleurs.js';
import { usePhoto } from '../garde-robe/photos.js';
import { cloCible, plageSansVeste, recommander } from '../garde-robe/recommandation.js';
import { resumer } from '../hooks/useJourneeMeteo.js';

const deg = (v) => `${Math.round(v)}°C`;
const clo = (v) => v.toFixed(2).replace('.', ',');

// « ton manteau » / « ta veste » : vêtements de dessus masculins, les autres sont féminins.
const MASCULINS = new Set(['manteau', 'impermeable', 'coupe-vent']);
function tonOuTa(piece) {
  const nom = piece.nom || typeParId(piece.type)?.libelle || '';
  return `${MASCULINS.has(piece.type) ? 'ton' : 'ta'} ${nom.charAt(0).toLowerCase()}${nom.slice(1)}`;
}
const majuscule = (texte) => texte.charAt(0).toUpperCase() + texte.slice(1);

const VERDICTS = {
  ideal: { libelle: 'Idéale', couleur: 'success' },
  leger: { libelle: 'Un peu légère', couleur: 'warning' },
  'trop-leger': { libelle: 'Trop légère', couleur: 'error' },
  chaud: { libelle: 'Un peu chaude', couleur: 'warning' },
};

function LignePiece({ piece }) {
  const photo = usePhoto(piece.id, piece.photoVersion);
  const couleur = couleurParId(piece.couleur);
  return (
    <Stack direction="row" spacing={1.5} alignItems="center">
      <Avatar
        variant="rounded"
        src={photo ?? undefined}
        sx={{ width: 40, height: 40, bgcolor: 'action.hover', '& img': { objectFit: 'contain' } }}
      >
        <CheckroomIcon sx={{ color: couleur?.hex ?? 'text.disabled', filter: 'drop-shadow(0 0 1px rgba(0,0,0,.7))' }} />
      </Avatar>
      <Box sx={{ minWidth: 0 }}>
        <Typography variant="body2" sx={{ fontWeight: 600 }} noWrap>
          {piece.nom || typeParId(piece.type)?.libelle}
        </Typography>
        <Typography variant="caption" color="text.secondary">
          {typeParId(piece.type)?.libelle} · {clo(piece.clo)} clo
        </Typography>
      </Box>
    </Stack>
  );
}

function Conseil({ icone, children }) {
  return (
    <Stack direction="row" spacing={1} alignItems="flex-start">
      <Box sx={{ color: 'text.secondary', display: 'flex', pt: 0.25 }}>{icone}</Box>
      <Typography variant="body2" color="text.secondary">
        {children}
      </Typography>
    </Stack>
  );
}

function CarteTenue({ tenue, numero, lignes, pluie }) {
  const verdict = VERDICTS[tenue.verdict];
  const pieces = [tenue.veste, tenue.intermediaire, tenue.haut, tenue.bas, ...tenue.accessoires].filter(Boolean);
  const plage = plageSansVeste(tenue, lignes);
  const veste = tenue.veste && tonOuTa(tenue.veste);

  return (
    <Card variant="outlined">
      <CardContent>
        <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2 }}>
          <Typography variant="subtitle1" component="h3" sx={{ fontWeight: 600 }}>
            Tenue {numero}
          </Typography>
          <Chip size="small" label={verdict.libelle} color={verdict.couleur} variant="outlined" />
        </Stack>

        <Stack spacing={1.25}>
          {pieces.map((p) => (
            <LignePiece key={p.id} piece={p} />
          ))}
        </Stack>

        <Stack spacing={0.75} sx={{ mt: 2 }}>
          <Typography variant="caption" color="text.secondary">
            Isolation {clo(tenue.clo)} clo · conseillé {clo(tenue.cible)} clo
          </Typography>
          {plage && plage.debut !== null && (
            <Conseil icone={<WbSunnyOutlinedIcon fontSize="inherit" />}>
              {plage.debut === plage.fin
                ? `Tu peux retirer ${veste} vers ${plage.debut}h.`
                : `Tu peux retirer ${veste} de ${plage.debut}h à ${plage.fin}h.`}
            </Conseil>
          )}
          {plage && plage.debut === null && (
            <Conseil icone={<WbSunnyOutlinedIcon fontSize="inherit" />}>Garde {veste} toute la journée.</Conseil>
          )}
          {pluie && tenue.veste?.impermeable && (
            <Conseil icone={<UmbrellaIcon fontSize="inherit" />}>{majuscule(veste)} te protège de la pluie.</Conseil>
          )}
          {pluie && !tenue.veste?.impermeable && tenue.accessoires.some((a) => a.type === 'parapluie') && (
            <Conseil icone={<UmbrellaIcon fontSize="inherit" />}>Prends ton parapluie.</Conseil>
          )}
          {tenue.verdict === 'trop-leger' && (
            <Conseil icone={<WarningAmberIcon fontSize="inherit" />}>
              Ta garde-robe manque de pièces chaudes pour ce froid.
            </Conseil>
          )}
        </Stack>
      </CardContent>
    </Card>
  );
}

/** « Comment s'habiller » : tenues de la garde-robe adaptées au ressenti de la journée. */
export default function CommentSHabiller({ lignes, pieces }) {
  const meteo = useMemo(() => {
    const r = resumer(lignes);
    if (!r) return null;
    const plusFroide = lignes.reduce((a, l) => (l.ressenti != null && (a == null || l.ressenti < a.ressenti) ? l : a), null);
    return {
      ressentiMin: r.ressentiMin,
      ressentiMax: r.ressentiMax,
      pluie: r.pluieTotale >= 0.5 || r.probaPluieMax >= 50,
      plusFroide,
    };
  }, [lignes]);

  const tenues = useMemo(() => (meteo ? recommander(pieces, meteo) : []), [pieces, meteo]);

  if (!meteo) return null;

  return (
    <Stack spacing={2} component="section">
      <Typography variant="h5" component="h2">
        Comment s'habiller
      </Typography>
      <Typography variant="body2" color="text.secondary">
        Ressenti de {deg(meteo.ressentiMin)}
        {meteo.plusFroide?.etape && ` au plus froid (${meteo.plusFroide.heure}h, ${meteo.plusFroide.etape.lieu.nom})`} à{' '}
        {deg(meteo.ressentiMax)} : il faut environ {clo(cloCible(meteo.ressentiMin))} clo au plus froid.
        {meteo.pluie && ' Pluie prévue.'}
      </Typography>
      {meteo.pluie && !pieces.some((p) => p.impermeable) && (
        <Conseil icone={<UmbrellaIcon fontSize="inherit" />}>
          Rien d'imperméable dans ta garde-robe : pense à un parapluie.
        </Conseil>
      )}

      {tenues.length === 0 ? (
        <Typography color="text.secondary">
          Ajoute au moins un haut et un bas dans ta{' '}
          <Link component={RouterLink} to="/garde-robe">
            garde-robe
          </Link>{' '}
          pour recevoir des propositions.
        </Typography>
      ) : (
        <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', sm: 'repeat(3, 1fr)' } }}>
          {tenues.map((t, i) => (
            <CarteTenue
              key={[t.haut, t.bas, t.intermediaire, t.veste].map((p) => p?.id).join('|')}
              tenue={t}
              numero={i + 1}
              lignes={lignes}
              pluie={meteo.pluie}
            />
          ))}
        </Box>
      )}

      <Typography variant="caption" color="text.secondary">
        Calcul sur le ressenti extérieur de toutes tes étapes, à partir de l'isolation (clo) de tes vêtements. Ce
        sont des estimations : tu peux ajuster la valeur de chaque pièce dans ta garde-robe.
      </Typography>
    </Stack>
  );
}
