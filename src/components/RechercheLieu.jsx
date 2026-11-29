import { useEffect, useState } from 'react';
import Autocomplete from '@mui/material/Autocomplete';
import TextField from '@mui/material/TextField';
import { rechercherLieux } from '../api/lieux.js';

const DELAI_FRAPPE_MS = 300;

function detail(lieu) {
  return [lieu.region, lieu.pays].filter(Boolean).join(', ');
}

/** Champ de recherche de ville (Open-Meteo géocodage), valeur = lieu ou null. */
export default function RechercheLieu({ value, onChange, label = 'Lieu' }) {
  const [saisie, setSaisie] = useState('');
  const [options, setOptions] = useState([]);
  const [chargement, setChargement] = useState(false);

  useEffect(() => {
    const texte = saisie.trim();
    if (texte.length < 2 || texte === value?.nom) return undefined;

    const controleur = new AbortController();
    const minuteur = setTimeout(() => {
      setChargement(true);
      rechercherLieux(texte, { signal: controleur.signal })
        .then(setOptions)
        .catch((err) => {
          if (err.name !== 'AbortError') setOptions([]);
        })
        .finally(() => setChargement(false));
    }, DELAI_FRAPPE_MS);

    return () => {
      clearTimeout(minuteur);
      controleur.abort();
    };
  }, [saisie, value]);

  return (
    <Autocomplete
      value={value}
      onChange={(_, lieu) => onChange(lieu)}
      inputValue={saisie}
      onInputChange={(_, texte) => setSaisie(texte)}
      options={value && !options.some((o) => o.id === value.id) ? [value, ...options] : options}
      filterOptions={(x) => x} // le filtrage est fait par l'API
      getOptionLabel={(lieu) => lieu.nom}
      isOptionEqualToValue={(a, b) => a.id === b.id}
      loading={chargement}
      loadingText="Recherche…"
      noOptionsText={saisie.trim().length < 2 ? 'Tape au moins 2 lettres' : 'Aucun lieu trouvé'}
      // eslint-disable-next-line no-unused-vars -- la clé fournie par MUI est le nom, pas unique (ville / canton)
      renderOption={({ key, ...props }, lieu) => (
        <li key={lieu.id} {...props}>
          <span>
            {lieu.nom}
            <span style={{ opacity: 0.6, marginLeft: 8, fontSize: '0.85em' }}>{detail(lieu)}</span>
          </span>
        </li>
      )}
      renderInput={(params) => <TextField {...params} label={label} />}
      sx={{ minWidth: 200, flex: 1 }}
    />
  );
}
