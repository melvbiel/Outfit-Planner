import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router';
import Container from '@mui/material/Container';
import CssBaseline from '@mui/material/CssBaseline';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import './index.css';
import Nav from './components/Nav.jsx';
import Meteo from './pages/Meteo.jsx';
import GardeRobe from './pages/GardeRobe.jsx';
import ReceptionPartage from './pages/ReceptionPartage.jsx';

// Thème clair ou sombre selon le réglage du système.
const theme = createTheme({ colorSchemes: { light: true, dark: true } });

// Service worker (app installable, hors ligne) : seulement en production, pour ne pas garder
// en cache des fichiers périmés pendant le développement.
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js'));
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <BrowserRouter>
        <Container maxWidth="md" sx={{ py: 2 }}>
          <Nav />
          <Routes>
            <Route path="/" element={<Meteo />} />
            <Route path="/garde-robe" element={<GardeRobe />} />
            <Route path="/importer" element={<ReceptionPartage />} />
            <Route path="/MesTenues" element={<Navigate to="/garde-robe" replace />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Container>
      </BrowserRouter>
    </ThemeProvider>
  </StrictMode>,
);
