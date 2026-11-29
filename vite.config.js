import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { gererApi } from './server/api.mjs';

// Branche l'API (server/api.mjs) sur le serveur de dev et de prévisualisation de Vite :
// un seul `npm run dev` suffit, pas besoin de lancer un second serveur.
function api() {
  const middleware = async (req, res, suivant) => {
    if (req.url.startsWith('/api/') && (await gererApi(req, res))) return;
    suivant();
  };
  return {
    name: 'outfit-planner-api',
    configureServer: (server) => void server.middlewares.use(middleware),
    configurePreviewServer: (server) => void server.middlewares.use(middleware),
  };
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), api()],
  // Les librairies d'IA chargent leurs propres fichiers wasm : Vite ne doit pas les pré-optimiser.
  optimizeDeps: { exclude: ['@huggingface/transformers', '@imgly/background-removal', 'onnxruntime-web'] },
  // Le worker d'IA (src/garde-robe/ia.worker.js) charge ses librairies à la demande : format module.
  worker: { format: 'es' },
});
