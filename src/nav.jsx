import * as React from 'react';
import Typography from '@mui/material/Typography';
import Breadcrumbs from '@mui/material/Breadcrumbs';
import Link from '@mui/material/Link';
import { Link as RouterLink } from 'react-router';

function handleClick(event) {
  event.preventDefault();
  console.info('You clicked a breadcrumb.');
}

export default function BasicBreadcrumbs() {
  return (
    <div role="presentation" onClick={handleClick}>
      <Breadcrumbs aria-label="breadcrumb">
        <Link component={RouterLink} to="/">
          Meteo
        </Link>
        <Link
          component={RouterLink} to="/MesTenues"
        >
          Mes tenues
        </Link>
      </Breadcrumbs>
    </div>
  );
}