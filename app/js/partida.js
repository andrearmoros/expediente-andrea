// Partida activa y modo de prueba. Todo sale de la URL: no se guarda nada,
// para que una prueba antigua no se cuele en la noche de la fiesta.
//   ?partida=prueba-x   usa otra partida (solo si empieza por "prueba")
//   &hora=22:30         simula esa hora (solo en partidas de prueba)
//   &local=1            guarda los eventos en este navegador, sin Firebase (solo en pruebas)
import { GAME, clave } from './data.js';

const q = new URLSearchParams(location.search);
const pedida = q.get('partida') || '';
export const TEST = /^prueba[a-z0-9-]{0,34}$/.test(pedida);
export const LOCAL = TEST && q.get('local') === '1';
export const HORA = TEST && /^\d{1,2}:\d{2}$/.test(q.get('hora') || '') ? q.get('hora') : null;
export const AGENTE = TEST ? q.get('agente') : null;
export const partida = () => TEST ? pedida : GAME.partida;

export function enlaceJugadores() {
  const prueba = new URLSearchParams();
  if (TEST) for (const k of ['partida', 'hora', 'local']) if (q.get(k)) prueba.set(k, q.get(k));
  const params = prueba.toString().replace('%3A', ':');
  return location.origin + location.pathname + (params ? '?' + params : '') + '#k=' + clave;
}
