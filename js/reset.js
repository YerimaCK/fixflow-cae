import { resetAll } from './server.js';
/** Remet toutes les données de démo à zéro puis recharge sur l'écran demandé (accueil par défaut). */
export async function demoReset(hash = '#/') {
  await resetAll();
  location.hash = hash;
  location.reload();
}
