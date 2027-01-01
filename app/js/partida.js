// Partida activa y modo de prueba. Todo sale de la URL: no se guarda nada,
// para que una prueba antigua no se cuele en la noche de la fiesta.
//   ?partida=prueba-x   usa otra partida (solo si empieza por "prueba")
//   &paso=4             salta a ese paso, del 1 al 10 (solo en partidas de prueba)
//   &local=1            guarda los eventos en este navegador, sin Firebase (solo en pruebas)
import { GAME, clave } from './data.js';

const q = new URLSearchParams(location.search);
const pedida = q.get('partida') || '';
export const TEST = /^prueba[a-z0-9-]{0,34}$/.test(pedida);
export const LOCAL = TEST && q.get('local') === '1';
export const PASO = TEST && /^([1-9]|10)$/.test(q.get('paso') || '') ? Number(q.get('paso')) : 0;
export const AGENTE = TEST ? q.get('agente') : null;
export const partida = () => TEST ? pedida : GAME.partida;

export function enlaceJugadores() {
  const prueba = new URLSearchParams();
  if (TEST) for (const k of ['partida', 'local']) if (q.get(k)) prueba.set(k, q.get(k));
  const params = prueba.toString();
  return location.origin + location.pathname + (params ? '?' + params : '') + '#k=' + clave;
}
