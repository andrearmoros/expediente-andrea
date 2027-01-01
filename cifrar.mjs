// Cifra contenido.mjs en app/contenido.enc (AES-GCM) y escribe en enlaces.txt los dos enlaces de la fiesta y el de ensayo.
// Uso:  node cifrar.mjs [https://direccion-de-la-web/]
// secreto.json guarda la clave y el id de la partida real. No borrarlo ni cambiarlo: los enlaces repartidos dejarían de valer.
import { randomBytes, createCipheriv } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import contenido from './contenido.mjs';
import { REAL, REHEARSAL, gameLink } from './app/js/partida.js';

const at = f => new URL(f, import.meta.url);
if (!existsSync(at('secreto.json'))) {
  writeFileSync(at('secreto.json'), JSON.stringify({
    clave: randomBytes(16).toString('base64url'),
    partida: 'final-' + randomBytes(9).toString('hex')
  }, null, 2));
}
const { clave, partida } = JSON.parse(readFileSync(at('secreto.json'), 'utf8'));

const iv = randomBytes(12);
const c = createCipheriv('aes-128-gcm', Buffer.from(clave, 'base64url'), iv);
const datos = JSON.stringify({ ...contenido, GAME: { ...contenido.GAME, partida } });
const out = Buffer.concat([iv, c.update(datos, 'utf8'), c.final(), c.getAuthTag()]);
writeFileSync(at('app/contenido.enc'), out.toString('base64'));

const base = process.argv[2] || 'https://andrearmoros.github.io/expediente-andrea/';
const objetivo = contenido.AGENTS.find(a => a.role === 'objetivo').code;
writeFileSync(at('enlaces.txt'), `PARA LA FIESTA
Jugadores (el mismo para todos; cada uno elige su nombre): ${gameLink(REAL, base, clave)}
Andrea (privado, enseña las soluciones): ${base}?c=${objetivo}#k=${clave}

PARA ENSAYAR (siempre el mismo). No lo repartas: enseña las soluciones y las misiones de todos.
Ensayo: ${gameLink(REHEARSAL, base, clave)}
`);
console.log('Listo: app/contenido.enc y enlaces.txt');
