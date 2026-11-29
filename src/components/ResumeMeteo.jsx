import Chip from '@mui/material/Chip';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import { resumer } from '../hooks/useJourneeMeteo.js';

const deg = (v) => `${Math.round(v)}°C`;
const mm = (v) => `${v.toFixed(1).replace('.', ',')} mm`;

/** Ce qui compte pour s'habiller : ressenti min/max, pluie, vent — sur la journée et par étape. */
export default function ResumeMeteo({ lignes }) {
  const global = resumer(lignes);
  if (!global) return null;

  const parEtape = [];
  for (const l of lignes) {
    if (!l.etape) continue;
    const derniere = parEtape.at(-1);
    if (derniere?.etape.id === l.etape.id) derniere.lignes.push(l);
    else parEtape.push({ etape: l.etape, lignes: [l] });
  }

  return (
    <Stack spacing={2}>
      <Stack direction="row" spacing={1} useFlexGap flexWrap="wrap">
        <Chip label={`Ressenti ${deg(global.ressentiMin)} → ${deg(global.ressentiMax)}`} color="primary" />
        <Chip label={`Température ${deg(global.tempMin)} → ${deg(global.tempMax)}`} variant="outlined" />
        <Chip
          label={`Pluie ${mm(global.pluieTotale)} · risque max ${global.probaPluieMax} %`}
          color={global.probaPluieMax >= 50 || global.pluieTotale >= 1 ? 'info' : 'default'}
          variant="outlined"
        />
        <Chip label={`Vent max ${Math.round(global.ventMax)} km/h`} variant="outlined" />
      </Stack>

      {parEtape.length > 1 && (
        <Table size="small" aria-label="Météo par étape">
          <TableHead>
            <TableRow>
              <TableCell>Étape</TableCell>
              <TableCell>Ressenti</TableCell>
              <TableCell>Pluie</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {parEtape.map(({ etape, lignes: heures }) => {
              const r = resumer(heures);
              return (
                <TableRow key={etape.id}>
                  <TableCell>
                    {etape.lieu.nom} ({etape.debut}h–{etape.fin}h)
                  </TableCell>
                  <TableCell>{r ? `${deg(r.ressentiMin)} → ${deg(r.ressentiMax)}` : '…'}</TableCell>
                  <TableCell>{r ? `${mm(r.pluieTotale)} (${r.probaPluieMax} %)` : '…'}</TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      )}
    </Stack>
  );
}
