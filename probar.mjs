// Comprueba las reglas del juego con partidas simuladas:  node probar.mjs
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
const { clave } = JSON.parse(readFileSync(new URL('secreto.json', import.meta.url)));
globalThis.localStorage = { getItem: () => null, setItem() {} };
globalThis.location = { hash: '#k=' + clave, search: '?partida=prueba-t&hora=01:20' };
globalThis.fetch = async () => ({ ok: true, text: async () => readFileSync(new URL('app/contenido.enc', import.meta.url), 'utf8') });
const D = await import('./app/js/data.js'); await D.loadData();
const G = await import('./app/js/game.js');

G.derive([]);   // fija el horario base
let n = 0;
const ev = (hora, agent, type, x = {}) => ({ id: 'e' + n++, ts: G.tsOf(hora) + n, agent, type, ...x });
const pts = e => { const s = G.derive(e); return [s.points.orbita, s.points.nocturno]; };

// Contenido coherente
const ids = D.AGENTS.map(a => a.id);
for (const q of D.QUIZZES) for (const x of q.questions) for (const a of x.answer) assert((x.options || ids).includes(a), x.text);
for (const m of D.MISSIONS) if (m.agent) assert(ids.includes(m.agent));
for (const list of [D.MISSIONS, D.LOCKS, D.CLUES, D.MESSAGES]) assert.equal(new Set(list.map(x => x.id)).size, list.length);
assert.deepEqual(D.FINAL.files.map(f => f.agent).sort(), [...ids].sort());
assert.equal(['Maku', 'Ortiz', 'Rafa', 'Cortijo', 'Huevo', 'España'].map(x => x[0]).join(''), 'MORCHE');

// Candados
const [l1, l2, l3] = D.LOCKS;
for (const [l, ok, ko] of [
  [l1, ['Morche', 'el MORCHE', 'En el morche!'], ['camama', 'málaga']],
  [l2, ['Moruno y Bayantol', 'byantolr, pinchito', 'LOBO TITÁN'], ['moruno', 'Fran y Bayantol', 'moruno bayantol fran rafa jose inma']],
  [l3, ['Paiba lleva tacones', 'paiba usa tacones en casa', 'PAIBA TACONES'], ['paiba lleva mocasines', 'lleva tacones']]
]) { ok.forEach(a => assert(G.lockMatches(l, a), a)); ko.forEach(a => assert(!G.lockMatches(l, a), a)); }

// Misión con confirmación
const m = ev('23:10', 'moruno', 'mission', { mission: 'p-moruno', target: 'ana' });
assert.deepEqual(pts([m]), [0, 0]);
assert.deepEqual(pts([m, ev('23:11', 'fran', 'confirm', { ref: m.id, value: 'si' })]), [0, 0], 'solo confirma el implicado');
assert.deepEqual(pts([m, ev('23:11', 'ana', 'confirm', { ref: m.id, value: 'si' })]), [0, 20]);
assert.deepEqual(pts([m, ev('23:11', 'andrea', 'confirm', { ref: m.id, value: 'si' })]), [0, 20]);
assert.deepEqual(pts([m, ev('23:11', 'ana', 'confirm', { ref: m.id, value: 'no' })]), [0, 0]);
assert.equal(G.derive([ev('23:10', 'moruno', 'mission', { mission: 'p-moruno', target: 'inma' })]).pending.length, 0, 'no vale un compañero');

const entra = (agent, movil) => ev('22:50', agent, 'roster', { ref: 'entrada', value: movil });
const dentro = G.derive([entra('ana', 'm1'), entra('ana', 'm1'), entra('fran', 'm2'), entra('fran', 'm3')]).entradas;
assert.deepEqual([dentro.ana.size, dentro.fran.size, dentro.rafa], [1, 2, undefined]);
assert.equal(G.derive([entra('ana', 'no')]).isa, true, 'entrar no cambia quién juega');
assert.equal(G.objetivoByCode('obj3').id, 'andrea');
assert(D.AGENTS.every(a => a.role === 'objetivo' || !a.code), 'solo Andrea tiene código');

// Candados: fallos, orden y límite
const lock = (h, a, t) => ev(h, a, 'lock', { lock: 'l1', answer: t });
assert.deepEqual(pts([lock('23:30', 'ana', 'x'), lock('23:31', 'inma', 'morche'), lock('23:32', 'fran', 'morche')]), [40, 100]);
assert.deepEqual(pts([1, 2, 3].map(() => lock('23:30', 'ana', 'x')).concat(lock('23:40', 'ana', 'morche'))), [-30, 0]);

// Concurso proporcional: todo ÓRBITA acierta, NOCTURNO nada; con y sin Isa
const quiz = team => team.flatMap(a => D.QUIZZES[0].questions.map(x => ev('23:30', a, 'quiz', { ref: 'q1-' + x.id, value: x.answer[0] })));
assert.deepEqual(pts(quiz(['alejandro', 'ana', 'bayantol', 'fran', 'jose'])), [40, 0]);
const sinIsa = ev('22:55', 'andrea', 'roster', { value: 'no' });
assert.deepEqual(pts([sinIsa, ...quiz(['alejandro', 'ana', 'bayantol', 'fran'])]), [40, 0]);
const s = G.derive([sinIsa]);
assert.deepEqual([s.team('orbita').length, s.team('nocturno').length, s.agencyOf('jose')], [4, 4, 'nocturno']);
assert(!G.missionsFor(G.agentById('inma'), s).some(x => x.id === 'p-extra'));
// Los dos equipos pueden sumar lo mismo en misiones personales
for (const st of [s, G.derive([])]) {
  const max = k => st.team(k).reduce((t, a) => t + G.missionsFor(a, st).filter(x => x.type === 'personal').length, 0);
  assert.equal(max('orbita'), max('nocturno'));
}

// Sabotaje, venta, puntos y poderes solo de Andrea
const b = ev('23:10', 'andrea', 'bonus', { target: 'orbita', value: '50' });
const sab = ev('23:20', 'ana', 'sabotage', { lock: 'l1' });
const r = G.derive([b, sab, ev('23:21', 'ana', 'sabotage', { lock: 'l1' })]);
assert.equal(r.points.orbita, 10); assert.equal(r.intel.nocturno.length, 1); assert.equal(r.intel.orbita.length, 0);
assert.equal(G.derive([sab]).intel.nocturno.length, 0, 'sin puntos no hay sabotaje');
assert.deepEqual(pts([ev('23:10', 'ana', 'bonus', { target: 'orbita', value: '50' })]), [0, 0]);
assert.equal(G.derive([b, ev('23:30', 'andrea', 'info', { target: 'orbita', value: '20', clue: 'c1a' })]).points.orbita, 30);

// Relámpago: solo gana la primera
const foto = { photo: 'data:image/jpeg;base64,x' };
assert.deepEqual(pts([ev('23:56', 'rafa', 'mission', { mission: 'r1', ...foto }), ev('23:57', 'fran', 'mission', { mission: 'r1', ...foto })]), [0, 40]);
assert(!G.flashAllowed(D.MISSIONS.find(x => x.id === 'x5'), G.derive([])));
// Al terminar no se puntúa
assert.deepEqual(pts([{ ...b, ts: G.tsOf('01:31') }]), [0, 0]);
// Horario: todo dentro de la partida y pistas gratis después de abrirse su candado
for (const x of [...D.MISSIONS.filter(m => m.at), ...D.LOCKS, ...D.QUIZZES, ...D.MESSAGES, ...D.CLUES.filter(c => c.free).map(c => ({ at: c.free }))])
  for (const h of [x.at, x.until]) if (h) assert(G.mins(h) >= G.mins(D.GAME.start) && G.mins(h) <= G.mins(D.GAME.end), h);
for (const c of D.CLUES) if (c.free) assert(G.mins(c.free) > G.mins(D.LOCKS.find(l => l.id === c.lock).at) || c.lock === 'l2');
// Comienzo elegido por Andrea: todo se desplaza lo mismo
const ini = (agent, value) => ({ id: 'i' + n++, ts: Date.now() - 1000 + n, agent, type: 'flash', ref: 'inicio', value });
G.derive([]); assert.equal(G.show('23:00'), '23:00');
G.derive([ini('andrea', '1440')]);
assert.deepEqual(['23:00', '23:20', '00:30', '01:30'].map(G.show), ['00:00', '00:20', '01:30', '02:30']);
assert.equal(G.showText('hasta las {00:08}.'), 'hasta las 01:08.');
assert(G.isOpen('00:15') && !G.isOpen('00:25'), 'a la 01:20 simulada van 80 minutos de juego');
G.derive([ini('andrea', '1440'), ini('andrea', '1470')]); assert.equal(G.show('23:00'), '00:30', 'vale la última');
G.derive([ini('ana', '1440')]); assert.equal(G.show('23:00'), '23:00', 'solo Andrea');
for (const x of D.MESSAGES) assert(!/\d:\d\d/.test(x.text.replace(/\{\d\d:\d\d\}/g, '')), 'hora fija en un texto: ' + x.id);
console.log('Todo correcto');
