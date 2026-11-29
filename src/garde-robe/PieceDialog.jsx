import { useEffect, useRef, useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import FormControl from '@mui/material/FormControl';
import FormControlLabel from '@mui/material/FormControlLabel';
import InputLabel from '@mui/material/InputLabel';
import LinearProgress from '@mui/material/LinearProgress';
import ListSubheader from '@mui/material/ListSubheader';
import MenuItem from '@mui/material/MenuItem';
import Select from '@mui/material/Select';
import Stack from '@mui/material/Stack';
import Switch from '@mui/material/Switch';
import TextField from '@mui/material/TextField';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import Typography from '@mui/material/Typography';
import AddAPhotoIcon from '@mui/icons-material/AddAPhoto';
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome';
import { CATEGORIES, EPAISSEURS, TYPES, cloCalcule, typeParId } from './catalogue.js';
import { COULEURS } from './couleurs.js';
import { usePhoto } from './photos.js';
import { preparerPhoto } from './traitementPhoto.js';
import { suggererTypes } from './ia.js';
import { useLocalStorage } from '../hooks/useLocalStorage.js';

const PIECE_VIDE = { type: '', nom: '', epaisseur: 'normale', couleur: '', impermeable: false };

const LIBELLES_ETAPES = {
  telechargement: 'Premier usage : téléchargement du modèle de détourage…',
  detourage: 'Détourage du vêtement…',
  'telechargement-reconnaissance': 'Premier usage : téléchargement du modèle de reconnaissance…',
  reconnaissance: 'Reconnaissance du type…',
};

function Pastille({ hex }) {
  return (
    <Box
      component="span"
      sx={{ width: 14, height: 14, borderRadius: '50%', bgcolor: hex, border: 1, borderColor: 'divider', mr: 1 }}
    />
  );
}

/**
 * Ajout ou modification d'une pièce. `piece` = null pour une nouvelle pièce.
 * `fichierInitial` / `nomInitial` : pré-remplissage (import depuis un lien).
 * onSave(piece, photo) : photo = Blob (nouvelle), null (retirée) ou undefined (inchangée).
 */
export default function PieceDialog({ open, piece, fichierInitial, nomInitial, onClose, onSave }) {
  const [form, setForm] = useState(() => ({ ...PIECE_VIDE, nom: nomInitial ?? '', ...piece }));
  // clo saisi à la main (texte, pour accepter « 0,4 ») ; null = calculé depuis le type et l'épaisseur.
  const [cloManuel, setCloManuel] = useState(piece?.cloManuel ? String(piece.clo) : null);
  const [detourage, setDetourage] = useLocalStorage('outfit-planner:detourage', true);

  const photoExistante = usePhoto(piece?.id, piece?.photoVersion);
  const [nouvellePhoto, setNouvellePhoto] = useState(null); // { blob, url } | null
  const [photoRetiree, setPhotoRetiree] = useState(false);
  const [fichierSource, setFichierSource] = useState(null); // pour refaire le traitement
  const [traitement, setTraitement] = useState(null); // { etape, progression }
  const [erreur, setErreur] = useState(null);
  const [suggestions, setSuggestions] = useState([]);
  const choixManuel = useRef({ type: Boolean(piece), couleur: Boolean(piece?.couleur) });
  const traitementEnCours = useRef(0);

  const modifier = (champs) => setForm((f) => ({ ...f, ...champs }));
  const clo =
    cloManuel !== null ? Number(cloManuel.replace(',', '.')) || 0 : cloCalcule(form.type, form.epaisseur);
  const apercu = nouvellePhoto?.url ?? (photoRetiree ? null : photoExistante);

  // Libère l'URL de l'aperçu quand elle change ou à la fermeture.
  useEffect(() => () => nouvellePhoto && URL.revokeObjectURL(nouvellePhoto.url), [nouvellePhoto]);

  const choisirType = (typeId, parUtilisateur = true) => {
    if (parUtilisateur) choixManuel.current.type = true;
    // Un imperméable ou un parapluie l'est par défaut ; on ne décoche pas un choix déjà fait.
    setForm((f) => ({ ...f, type: typeId, impermeable: f.impermeable || Boolean(typeParId(typeId)?.impermeable) }));
  };

  const traiter = async (fichier, avecDetourage) => {
    const numero = ++traitementEnCours.current;
    const aJour = () => numero === traitementEnCours.current; // ignore un ancien traitement
    setErreur(null);
    setSuggestions([]);
    try {
      const resultat = await preparerPhoto(fichier, {
        detourage: avecDetourage,
        onEtape: (e) => aJour() && setTraitement(e),
      });
      if (!aJour()) return;
      setNouvellePhoto({ blob: resultat.vignette, url: URL.createObjectURL(resultat.vignette) });
      setPhotoRetiree(false);
      if (resultat.erreurDetourage) setErreur(resultat.erreurDetourage);
      if (resultat.couleur && !choixManuel.current.couleur) modifier({ couleur: resultat.couleur.id });

      setTraitement({ etape: 'reconnaissance', progression: null });
      const types = await suggererTypes(resultat.pourReconnaissance, {
        onProgression: (p) => aJour() && setTraitement({ etape: 'telechargement-reconnaissance', progression: p }),
      });
      if (!aJour()) return;
      setSuggestions(types);
      if (!choixManuel.current.type && types[0]) choisirType(types[0].type, false);
    } catch (err) {
      if (aJour()) setErreur(err.message);
    } finally {
      if (aJour()) setTraitement(null);
    }
  };

  const choisirPhoto = (event) => {
    const fichier = event.target.files?.[0];
    event.target.value = ''; // permet de rechoisir le même fichier
    if (!fichier) return;
    setFichierSource(fichier);
    traiter(fichier, detourage);
  };

  // Import depuis un lien : la photo arrive avec le formulaire.
  useEffect(() => {
    if (fichierInitial) {
      setFichierSource(fichierInitial);
      traiter(fichierInitial, detourage);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- une seule fois, à l'ouverture
  }, []);

  const basculerDetourage = (actif) => {
    setDetourage(actif);
    if (fichierSource) traiter(fichierSource, actif);
  };

  const enregistrer = (event) => {
    event.preventDefault();
    const photo = nouvellePhoto ? nouvellePhoto.blob : photoRetiree ? null : undefined;
    onSave(
      {
        ...form,
        id: piece?.id ?? crypto.randomUUID(),
        categorie: typeParId(form.type).categorie,
        nom: form.nom.trim(),
        clo,
        cloManuel: cloManuel !== null,
        photoVersion: photo ? Date.now() : photo === null ? null : (piece?.photoVersion ?? null),
        creeLe: piece?.creeLe ?? new Date().toISOString(),
      },
      photo,
    );
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      fullWidth
      maxWidth="xs"
      slotProps={{ paper: { component: 'form', onSubmit: enregistrer } }}
    >
      <DialogTitle>{piece ? 'Modifier la pièce' : 'Nouvelle pièce'}</DialogTitle>
      <DialogContent>
        <Stack spacing={2.5} sx={{ pt: 1 }}>
          <Stack direction="row" spacing={2} alignItems="center">
            <Box
              sx={{
                width: 112,
                height: 112,
                borderRadius: 2,
                bgcolor: 'action.hover',
                backgroundImage: apercu ? `url(${apercu})` : 'none',
                backgroundSize: 'contain',
                backgroundRepeat: 'no-repeat',
                backgroundPosition: 'center',
                flexShrink: 0,
              }}
            />
            <Stack spacing={1}>
              <Button variant="outlined" component="label" startIcon={<AddAPhotoIcon />} disabled={Boolean(traitement)}>
                {apercu ? 'Changer la photo' : 'Ajouter une photo'}
                <input type="file" accept="image/*" hidden onChange={choisirPhoto} />
              </Button>
              <FormControlLabel
                control={
                  <Switch
                    size="small"
                    checked={detourage}
                    onChange={(e) => basculerDetourage(e.target.checked)}
                    disabled={Boolean(traitement)}
                  />
                }
                label={<Typography variant="body2">Enlever le fond</Typography>}
              />
              {apercu && !traitement && (
                <Button
                  size="small"
                  color="inherit"
                  onClick={() => {
                    setNouvellePhoto(null);
                    setFichierSource(null);
                    setPhotoRetiree(true);
                  }}
                >
                  Retirer la photo
                </Button>
              )}
            </Stack>
          </Stack>

          {traitement && (
            <Box>
              <Typography variant="body2" color="text.secondary" gutterBottom>
                {LIBELLES_ETAPES[traitement.etape]}
              </Typography>
              <LinearProgress
                variant={traitement.progression == null ? 'indeterminate' : 'determinate'}
                value={(traitement.progression ?? 0) * 100}
              />
            </Box>
          )}
          {erreur && <Alert severity="warning">{erreur}</Alert>}

          <FormControl fullWidth required>
            <InputLabel id="piece-type-label">Type</InputLabel>
            <Select
              labelId="piece-type-label"
              id="piece-type"
              label="Type"
              value={form.type}
              onChange={(e) => choisirType(e.target.value)}
            >
              {CATEGORIES.flatMap((c) => [
                <ListSubheader key={`cat-${c.id}`}>{c.libelle}</ListSubheader>,
                ...TYPES.filter((t) => t.categorie === c.id).map((t) => (
                  <MenuItem key={t.id} value={t.id}>
                    {t.libelle}
                  </MenuItem>
                )),
              ])}
            </Select>
          </FormControl>
          {suggestions.length > 0 && (
            <Stack direction="row" spacing={1} alignItems="center" useFlexGap flexWrap="wrap">
              <AutoAwesomeIcon fontSize="small" color="action" titleAccess="Suggestions" />
              {suggestions.map((s) => (
                <Chip
                  key={s.type}
                  size="small"
                  label={typeParId(s.type)?.libelle}
                  color={form.type === s.type ? 'primary' : 'default'}
                  variant={form.type === s.type ? 'filled' : 'outlined'}
                  onClick={() => choisirType(s.type)}
                />
              ))}
            </Stack>
          )}

          <TextField
            label="Nom (facultatif)"
            placeholder="ex. Jean brut, pull marin…"
            value={form.nom}
            onChange={(e) => modifier({ nom: e.target.value })}
          />

          <FormControl fullWidth>
            <InputLabel id="piece-couleur-label">Couleur</InputLabel>
            <Select
              labelId="piece-couleur-label"
              id="piece-couleur"
              label="Couleur"
              value={form.couleur}
              onChange={(e) => {
                choixManuel.current.couleur = true;
                modifier({ couleur: e.target.value });
              }}
              renderValue={(id) => {
                const c = COULEURS.find((x) => x.id === id);
                return c ? (
                  <Stack direction="row" alignItems="center">
                    <Pastille hex={c.hex} />
                    {c.libelle}
                  </Stack>
                ) : (
                  ''
                );
              }}
            >
              <MenuItem value="">
                <em>Non précisée</em>
              </MenuItem>
              {COULEURS.map((c) => (
                <MenuItem key={c.id} value={c.id}>
                  <Pastille hex={c.hex} />
                  {c.libelle}
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          <Box>
            <Typography variant="body2" color="text.secondary" gutterBottom id="piece-epaisseur-label">
              Épaisseur
            </Typography>
            <ToggleButtonGroup
              exclusive
              size="small"
              value={form.epaisseur}
              onChange={(_, v) => v && modifier({ epaisseur: v })}
              aria-labelledby="piece-epaisseur-label"
            >
              {EPAISSEURS.map((e) => (
                <ToggleButton key={e.id} value={e.id}>
                  {e.libelle}
                </ToggleButton>
              ))}
            </ToggleButtonGroup>
          </Box>

          <Stack direction="row" spacing={1} alignItems="center">
            <TextField
              label="Isolation (clo)"
              size="small"
              value={cloManuel ?? String(clo).replace('.', ',')}
              onChange={(e) => setCloManuel(e.target.value)}
              slotProps={{ htmlInput: { inputMode: 'decimal' } }}
              helperText={cloManuel === null ? 'Calculé selon le type et l’épaisseur' : 'Valeur personnalisée'}
              sx={{ width: 200 }}
            />
            {cloManuel !== null && (
              <Button size="small" onClick={() => setCloManuel(null)}>
                Par défaut
              </Button>
            )}
          </Stack>

          <FormControlLabel
            control={
              <Switch checked={form.impermeable} onChange={(e) => modifier({ impermeable: e.target.checked })} />
            }
            label="Protège de la pluie"
          />
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Annuler</Button>
        <Button type="submit" variant="contained" disabled={!form.type || Boolean(traitement)}>
          Enregistrer
        </Button>
      </DialogActions>
    </Dialog>
  );
}
