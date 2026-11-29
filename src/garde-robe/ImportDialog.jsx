import { useEffect, useState } from 'react';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import LinearProgress from '@mui/material/LinearProgress';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { importerProduit } from '../api/import.js';

/**
 * Import d'un vêtement depuis la page d'une boutique : on colle le lien (ou il arrive par le
 * menu « Partager » du téléphone), le serveur récupère la photo et le nom du produit.
 */
export default function ImportDialog({ open, lienInitial, onClose, onImporte }) {
  const [lien, setLien] = useState(lienInitial ?? '');
  const [chargement, setChargement] = useState(false);
  const [erreur, setErreur] = useState(null);

  const importer = async (url) => {
    setErreur(null);
    setChargement(true);
    try {
      onImporte(await importerProduit(url));
    } catch (err) {
      setErreur(err.message);
    } finally {
      setChargement(false);
    }
  };

  // Lien reçu par le partage : on lance directement.
  useEffect(() => {
    if (lienInitial) importer(lienInitial);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- une seule fois, à l'ouverture
  }, []);

  return (
    <Dialog
      open={open}
      onClose={onClose}
      fullWidth
      maxWidth="xs"
      slotProps={{
        paper: {
          component: 'form',
          onSubmit: (e) => {
            e.preventDefault();
            importer(lien);
          },
        },
      }}
    >
      <DialogTitle>Importer depuis une boutique</DialogTitle>
      <DialogContent>
        <Stack spacing={2} sx={{ pt: 1 }}>
          <Typography variant="body2" color="text.secondary">
            Colle le lien de la page du produit. Sur Android, avec l'app installée, tu peux aussi utiliser
            « Partager » depuis le site de la boutique.
          </Typography>
          <TextField
            label="Lien du produit"
            placeholder="https://…"
            value={lien}
            onChange={(e) => setLien(e.target.value)}
            autoFocus
            fullWidth
            disabled={chargement}
          />
          {chargement && <LinearProgress />}
          {erreur && <Alert severity="error">{erreur}</Alert>}
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Annuler</Button>
        <Button type="submit" variant="contained" disabled={!lien.trim() || chargement}>
          Importer
        </Button>
      </DialogActions>
    </Dialog>
  );
}
