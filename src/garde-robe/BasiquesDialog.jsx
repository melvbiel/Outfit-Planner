import { useState } from 'react';
import Button from '@mui/material/Button';
import Checkbox from '@mui/material/Checkbox';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import List from '@mui/material/List';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import { BASIQUES } from './basiques.js';
import { nouvellePiece, typeParId } from './catalogue.js';
import { couleurParId } from './couleurs.js';

/** Ajout groupé de pièces courantes, sans photo. Celles déjà présentes (même nom) sont grisées. */
export default function BasiquesDialog({ open, nomsExistants, onClose, onAjouter }) {
  const [coches, setCoches] = useState(() => new Set());

  const basculer = (nom) =>
    setCoches((s) => {
      const n = new Set(s);
      if (n.has(nom)) n.delete(nom);
      else n.add(nom);
      return n;
    });

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="xs" scroll="paper">
      <DialogTitle>Ajouter des basiques</DialogTitle>
      <DialogContent dividers sx={{ p: 0 }}>
        <List dense>
          {BASIQUES.map((b) => {
            const present = nomsExistants.has(b.nom);
            return (
              <ListItemButton key={b.nom} onClick={() => basculer(b.nom)} disabled={present}>
                <ListItemIcon>
                  <Checkbox edge="start" checked={present || coches.has(b.nom)} tabIndex={-1} disableRipple />
                </ListItemIcon>
                <ListItemText
                  primary={b.nom}
                  secondary={present ? 'Déjà dans ta garde-robe' : `${typeParId(b.type).libelle} · ${couleurParId(b.couleur).libelle}`}
                />
              </ListItemButton>
            );
          })}
        </List>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Annuler</Button>
        <Button
          variant="contained"
          disabled={coches.size === 0}
          onClick={() => onAjouter(BASIQUES.filter((b) => coches.has(b.nom)).map((b) => nouvellePiece(b)))}
        >
          Ajouter {coches.size > 0 ? `(${coches.size})` : ''}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
