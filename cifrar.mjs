// Cifra contenido.mjs en app/contenido.enc (AES-GCM) y escribe el enlace de los jugadores y el de Andrea.
// Uso:  node cifrar.mjs [https://direccion-de-la-web/]
// secreto.json guarda la clave y el id de la partida real. No borrarlo ni cambiarlo: los enlaces repartidos dejarían de valer.
import { randomBytes, createCipheriv } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import contenido from './contenido.mjs';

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
const jugadores = extra => `${base}${extra ? '?' + extra : ''}#k=${clave}`;
const andrea = extra => `${base}?c=${objetivo}${extra ? '&' + extra : ''}#k=${clave}`;
const ensayo = 'partida=prueba-ensayo-' + Date.now().toString(36);
writeFileSync(at('enlaces.txt'), `PARA LA FIESTA
Jugadores (el mismo para todos; cada uno elige su nombre): ${jugadores('')}
Andrea (privado, enseña las soluciones): ${andrea('')}

PARA ENSAYAR (partida nueva cada vez que se ejecuta cifrar.mjs; Andrea la empieza en Control). No lo repartas: enseña las misiones.
Jugadores: ${jugadores(ensayo)}
Andrea: ${andrea(ensayo)}

Panel de pruebas (solo en este ordenador): http://localhost:5173/panel.html#k=${clave}
`);
console.log('Listo: app/contenido.enc y enlaces.txt');
