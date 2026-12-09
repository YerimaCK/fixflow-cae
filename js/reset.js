import { resetAll } from './server.js';
/** Remet toutes les données de démo à zéro puis revient à l'accueil. */
export async function demoReset() {
  await resetAll();
  location.hash = '#/';
  location.reload();
}
