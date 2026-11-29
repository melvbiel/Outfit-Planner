import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardActions from '@mui/material/CardActions';
import CardContent from '@mui/material/CardContent';
import Chip from '@mui/material/Chip';
import IconButton from '@mui/material/IconButton';
import Snackbar from '@mui/material/Snackbar';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import AddIcon from '@mui/icons-material/Add';
import CheckroomIcon from '@mui/icons-material/Checkroom';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import LinkIcon from '@mui/icons-material/Link';
import PlaylistAddIcon from '@mui/icons-material/PlaylistAdd';
import UmbrellaIcon from '@mui/icons-material/Umbrella';
import BasiquesDialog from '../garde-robe/BasiquesDialog.jsx';
import ImportDialog from '../garde-robe/ImportDialog.jsx';
import PieceDialog from '../garde-robe/PieceDialog.jsx';
import { CATEGORIES, EPAISSEURS, typeParId } from '../garde-robe/catalogue.js';
import { couleurParId } from '../garde-robe/couleurs.js';
import { enregistrerPhoto, supprimerPhoto, usePhoto } from '../garde-robe/photos.js';
import { creerGardeRobeDemo } from '../garde-robe/demo.js';
import { useGardeRobe } from '../garde-robe/useGardeRobe.js';

const formatClo = (clo) => `${String(clo).replace('.', ',')} clo`;

function CartePiece({ piece, onModifier, onSupprimer }) {
  const type = typeParId(piece.type);
  const epaisseur = EPAISSEURS.find((e) => e.id === piece.epaisseur);
  const couleur = couleurParId(piece.couleur);
  const photo = usePhoto(piece.id, piece.photoVersion);

  return (
    <Card variant="outlined" sx={{ display: 'flex', flexDirection: 'column' }}>
      <Box sx={{ height: 170, position: 'relative', display: 'grid', placeItems: 'center', bgcolor: 'action.hover' }}>
        {photo ? (
          <Box
            component="img"
            src={photo}
            alt={piece.nom || type?.libelle}
            sx={{ position: 'absolute', inset: 8, width: 'calc(100% - 16px)', height: 'calc(100% - 16px)', objectFit: 'contain' }}
          />
        ) : (
          <CheckroomIcon
            sx={(theme) => ({
              fontSize: 64,
              color: couleur?.hex ?? 'text.disabled',
              opacity: couleur ? 1 : 0.4,
              // contour : un vêtement blanc reste visible sur fond clair, un noir sur fond sombre
              filter: couleur ? 'drop-shadow(0 0 1px rgba(0,0,0,.9)) drop-shadow(0 0 0.5px rgba(0,0,0,.9))' : 'none',
              ...theme.applyStyles('dark', {
                filter: couleur
                  ? 'drop-shadow(0 0 1px rgba(255,255,255,.9)) drop-shadow(0 0 0.5px rgba(255,255,255,.9))'
                  : 'none',
              }),
            })}
          />
        )}
      </Box>
      <CardContent sx={{ flex: 1, pb: 1 }}>
        <Typography sx={{ fontWeight: 600 }}>{piece.nom || type?.libelle}</Typography>
        {piece.nom && (
          <Typography variant="body2" color="text.secondary">
            {type?.libelle}
          </Typography>
        )}
        <Stack direction="row" spacing={0.5} useFlexGap flexWrap="wrap" sx={{ mt: 1 }}>
          <Chip size="small" label={formatClo(piece.clo)} />
          {couleur && (
            <Chip
              size="small"
              variant="outlined"
              label={couleur.libelle}
              icon={
                <Box
                  component="span"
                  sx={{ width: 10, height: 10, borderRadius: '50%', bgcolor: couleur.hex, border: 1, borderColor: 'divider' }}
                />
              }
            />
          )}
          {epaisseur && epaisseur.id !== 'normale' && <Chip size="small" variant="outlined" label={epaisseur.libelle} />}
          {piece.impermeable && <Chip size="small" variant="outlined" icon={<UmbrellaIcon />} label="Pluie" />}
        </Stack>
      </CardContent>
      <CardActions sx={{ pt: 0 }}>
        <IconButton size="small" aria-label="Modifier" onClick={onModifier}>
          <EditOutlinedIcon fontSize="small" />
        </IconButton>
        <IconButton size="small" aria-label="Supprimer" onClick={onSupprimer}>
          <DeleteOutlineIcon fontSize="small" />
        </IconButton>
      </CardActions>
    </Card>
  );
}

export default function GardeRobe() {
  const [pieces, setPieces, erreurStockage] = useGardeRobe();
  const location = useLocation();
  const navigate = useNavigate();
  // Fenêtre ouverte : { type: 'piece' | 'basiques' | 'import', … }. `cle` remet le contenu à zéro.
  const [dialogue, setDialogue] = useState(() =>
    location.state?.partage
      ? {
          type: 'import',
          lienInitial: location.state.partage,
          titrePartage: location.state.titrePartage,
          cle: Date.now(),
        }
      : null,
  );
  const [supprimee, setSupprimee] = useState(null); // pour « Annuler »
  const [erreur, setErreur] = useState(null);

  // Le lien partagé ne doit pas rouvrir l'import si on recharge la page.
  useEffect(() => {
    if (location.state?.partage) navigate(location.pathname, { replace: true, state: null });
  }, [location, navigate]);

  const fermer = () => setDialogue(null);
  const ouvrirPiece = (piece = null, extra = {}) => setDialogue({ type: 'piece', piece, cle: Date.now(), ...extra });

  const enregistrer = async (piece, photo) => {
    try {
      if (photo) await enregistrerPhoto(piece.id, photo);
      else if (photo === null) await supprimerPhoto(piece.id);
    } catch (err) {
      setErreur(`Impossible d'enregistrer la photo : ${err.message}`);
      return;
    }
    const ok = setPieces((liste) =>
      liste.some((p) => p.id === piece.id) ? liste.map((p) => (p.id === piece.id ? piece : p)) : [...liste, piece],
    );
    if (ok) fermer();
  };

  // La photo n'est vraiment effacée qu'une fois le « Annuler » passé.
  const finaliserSuppression = (piece) => piece && supprimerPhoto(piece.id).catch(() => {});

  const supprimer = (piece) => {
    finaliserSuppression(supprimee);
    setPieces((liste) => liste.filter((p) => p.id !== piece.id));
    setSupprimee(piece);
  };

  const annulerSuppression = () => {
    setPieces((liste) => [...liste, supprimee]);
    setSupprimee(null);
  };

  return (
    <Stack spacing={3}>
      <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ sm: 'center' }} spacing={2}>
        <Typography variant="h5" component="h1">
          Ma garde-robe
        </Typography>
        <Stack direction="row" spacing={1} useFlexGap flexWrap="wrap">
          <Button variant="outlined" startIcon={<PlaylistAddIcon />} onClick={() => setDialogue({ type: 'basiques', cle: Date.now() })}>
            Basiques
          </Button>
          <Button variant="outlined" startIcon={<LinkIcon />} onClick={() => setDialogue({ type: 'import', cle: Date.now() })}>
            Depuis un lien
          </Button>
          <Button variant="contained" startIcon={<AddIcon />} onClick={() => ouvrirPiece()}>
            Ajouter
          </Button>
        </Stack>
      </Stack>

      {erreurStockage && (
        <Alert severity="error">
          Impossible d'enregistrer : le stockage du navigateur est plein ou indisponible ({erreurStockage.name}).
        </Alert>
      )}
      {erreur && (
        <Alert severity="error" onClose={() => setErreur(null)}>
          {erreur}
        </Alert>
      )}

      {pieces.length === 0 && (
        <Stack spacing={2} alignItems="flex-start">
          <Typography color="text.secondary">
            Ta garde-robe est vide. Prends tes vêtements en photo (le fond est enlevé et le type deviné
            automatiquement), importe-les depuis le site d'une boutique, ou commence par les basiques.
          </Typography>
          <Button variant="text" onClick={() => setPieces(creerGardeRobeDemo())}>
            Charger la garde-robe de démo
          </Button>
        </Stack>
      )}

      {CATEGORIES.map((categorie) => {
        const dansCategorie = pieces.filter((p) => p.categorie === categorie.id);
        if (dansCategorie.length === 0) return null;
        return (
          <Box key={categorie.id} component="section">
            <Typography variant="h6" component="h2" gutterBottom>
              {categorie.libelle}{' '}
              <Typography component="span" color="text.secondary">
                ({dansCategorie.length})
              </Typography>
            </Typography>
            <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))' }}>
              {dansCategorie.map((piece) => (
                <CartePiece
                  key={piece.id}
                  piece={piece}
                  onModifier={() => ouvrirPiece(piece)}
                  onSupprimer={() => supprimer(piece)}
                />
              ))}
            </Box>
          </Box>
        );
      })}

      {dialogue?.type === 'piece' && (
        <PieceDialog
          key={dialogue.cle}
          open
          piece={dialogue.piece}
          fichierInitial={dialogue.fichierInitial}
          nomInitial={dialogue.nomInitial}
          onClose={fermer}
          onSave={enregistrer}
        />
      )}
      {dialogue?.type === 'basiques' && (
        <BasiquesDialog
          key={dialogue.cle}
          open
          nomsExistants={new Set(pieces.map((p) => p.nom))}
          onClose={fermer}
          onAjouter={(nouvelles) => {
            if (setPieces((liste) => [...liste, ...nouvelles])) fermer();
          }}
        />
      )}
      {dialogue?.type === 'import' && (
        <ImportDialog
          key={dialogue.cle}
          open
          lienInitial={dialogue.lienInitial}
          onClose={fermer}
          onImporte={({ fichier, nom }) =>
            ouvrirPiece(null, { fichierInitial: fichier, nomInitial: nom || dialogue.titrePartage || '' })
          }
        />
      )}

      <Snackbar
        open={supprimee !== null}
        autoHideDuration={5000}
        onClose={(_, raison) => {
          if (raison === 'clickaway') return;
          finaliserSuppression(supprimee);
          setSupprimee(null);
        }}
        message="Pièce supprimée"
        action={
          <Button color="inherit" size="small" onClick={annulerSuppression}>
            Annuler
          </Button>
        }
      />
    </Stack>
  );
}
