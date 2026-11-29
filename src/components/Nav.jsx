import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';
import { Link as RouterLink, useLocation } from 'react-router';

const PAGES = [
  { chemin: '/', libelle: 'Météo' },
  { chemin: '/garde-robe', libelle: 'Garde-robe' },
];

export default function Nav() {
  const { pathname } = useLocation();
  const active = PAGES.some((p) => p.chemin === pathname) ? pathname : false;

  return (
    <Tabs value={active} aria-label="Navigation" sx={{ mb: 3 }}>
      {PAGES.map((p) => (
        <Tab key={p.chemin} label={p.libelle} value={p.chemin} component={RouterLink} to={p.chemin} />
      ))}
    </Tabs>
  );
}
