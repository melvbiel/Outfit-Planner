import { useLocalStorage } from '../hooks/useLocalStorage.js';
import { creerGardeRobeDemo } from './demo.js';

/** Liste des pièces (localStorage), partagée par les pages Météo et Garde-robe. Démo au premier lancement. */
export const useGardeRobe = () => useLocalStorage('outfit-planner:garde-robe:v1', creerGardeRobeDemo);
