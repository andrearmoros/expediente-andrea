// Comprueba las reglas del juego con partidas simuladas:  node probar.mjs
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
const { clave } = JSON.parse(readFileSync(new URL('secreto.json', import.meta.url)));
globalThis.localStorage = { getItem: () => null, setItem() {} };
globalThis.location = { hash: '#k=' + clave };
globalThis.fetch = async () => ({ ok: true, text: async () => readFileSync(new URL('app/contenido.enc', import.meta.url), 'utf8') });
const D = await import('./app/js/data.js'); await D.loadData();
const G = await import('./app/js/game.js');
const P = await import('./app/js/partida.js');

for (const search of ['', '?c=x', '?utm_source=chat']) assert.equal(P.selectGame(search), 'real', search);
for (const search of ['?partida=ensayo', '?c=x&partida=ensayo']) assert.equal(P.selectGame(search), 'ensayo', search);
for (const search of ['?partida=', '?partida', '?partida=prueba', '?partida=prueba-ensayo-abc', '?partida=prueba-x&local=1&paso=4', '?partida=ENSAYO',
  '?partida=ensayo-inicial', '?partida=real', '?partida=ensayo&partida=prueba-x']) assert.equal(P.selectGame(search), null, search + ' no abre ninguna partida');
assert.equal(P.gameLink('real', 'https://x.test/', 'K'), 'https://x.test/#k=K');
assert.equal(P.gameLink('ensayo', 'https://x.test/', 'K'), 'https://x.test/?partida=ensayo#k=K');

const rules = readFileSync(new URL('firestore.rules', import.meta.url), 'utf8');
const validGameName = new RegExp(rules.match(/partida\.matches\('(.+?)'\)/)[1]);
const quoted = (start, end) => [...rules.split(start)[1].split(end)[0].matchAll(/'(\w+)'/g)].map(x => x[1]);
const restart = id => P.restartRecord('ensayo', id);
const stored = (id, ts, record) => ({ id, ts, ...record });
const [first, second] = ['aaaaaaaaaaaaaaaa', 'bbbbbbbbbbbbbbbb'];
const record = restart(first);
assert(Object.keys(record).every(k => quoted('hasOnly(', ')').includes(k)));
assert(quoted('data.type in [', ']').includes(record.type));
assert(quoted('data.agency in [', ']').includes(record.agency));
assert(record.agent.length <= 30 && record.ref.length <= 60 && record.value.length <= 200);
assert.throws(() => P.restartRecord('real', first), 'la partida real no se puede empezar de nuevo');
assert.throws(() => P.restartRecord(null, first));
const before = P.currentRun([]), afterFirst = P.currentRun([stored('x', 1, record)]), afterSecond = P.currentRun([stored('y', 2, restart(second)), stored('x', 1, record)]);
assert.equal(new Set(['ensayo', before, afterFirst, afterSecond]).size, 4, 'cada reinicio tiene su propio historial, distinto de la dirección fija');
for (const name of ['ensayo', before, afterFirst, afterSecond]) assert(validGameName.test(name), name);
assert.equal(afterSecond, P.currentRun([stored('z', 9, restart(second))]), 'vale el último reinicio, llegue en el orden que llegue');
const tie = [stored('x', 5, record), stored('y', 5, restart(second))];
assert.equal(P.currentRun(tie), P.currentRun([...tie].reverse()), 'dos reinicios a la vez dejan a todos en el mismo ensayo');
for (const other of [{ ...restart(second), ref: 'juego' }, { ...restart(second), type: 'info' }, { ...restart(second), value: '../x' }, { ...restart(second), value: undefined }])
  assert.equal(P.currentRun([stored('x', 1, record), stored('y', 2, other)]), afterFirst, 'lo que no es un reinicio no cambia de ensayo');

let n = 0;
const ev = (agent, type, x = {}) => ({ id: 'e' + ++n, ts: 1000 * n, agent, type, ...x });
const siguiente = (value, agent = 'andrea') => ev(agent, 'step', { ref: 'juego', value: String(value) });
const avanza = (desde, hasta) => Array.from({ length: hasta - desde + 1 }, (_, i) => siguiente(desde + i));
const puntos = e => { const s = G.derive(e); return [s.points.orbita, s.points.nocturno]; };

assert.equal(G.derive([]).step, 0);
assert.deepEqual([1, 2, 3, 4, 9].map(G.stepInfo).map(x => [x.phase, x.kind]),
  [[1, 'photo'], [1, 'quiz'], [1, 'lock'], [2, 'photo'], [3, 'lock']]);
assert.deepEqual([G.derive(avanza(1, 9)).step, G.derive(avanza(1, 9)).over], [9, false]);
assert.deepEqual([G.derive(avanza(1, 10)).step, G.derive(avanza(1, 10)).over], [10, true]);
assert.equal(G.derive([...avanza(1, 3), siguiente(4), siguiente(4)]).step, 4, 'dos toques o dos móviles no saltan un paso');
assert.equal(G.derive([...avanza(1, 3), siguiente(5)]).step, 3, 'no se puede saltar');
assert.equal(G.derive([siguiente(1, 'ana')]).step, 0, 'solo Andrea');
const salto = value => ev('andrea', 'step', { ref: 'salto', value: String(value) });
assert.equal(G.derive([salto(6)]).step, 0, 'los saltos antiguos se ignoran');
assert.equal(G.derive([...avanza(1, 3), salto(4)]).step, 3);
assert.equal(G.derive([...avanza(1, 10), salto(1)]).page, 0, 'un salto antiguo no pasa las pantallas del final');
const pagina = ev('ana', 'step', { value: '1' });
assert.equal(G.derive([...avanza(1, 9), pagina]).page, 0);
assert.equal(G.derive([...avanza(1, 10), { ...pagina, ts: 1000 * ++n }]).page, 1);

// Contenido coherente
const ids = D.AGENTS.map(a => a.id);
for (const q of D.QUIZZES) for (const x of q.questions) for (const a of x.answer) assert((x.options || ids).includes(a), x.text);
for (const m of D.MISSIONS) if (m.agent) assert(ids.includes(m.agent));
for (const list of [D.MISSIONS, D.LOCKS, D.CLUES, D.MESSAGES]) assert.equal(new Set(list.map(x => x.id)).size, list.length);
assert.deepEqual(D.FINAL.files.map(f => f.agent).sort(), [...ids].sort());
assert.equal(['Maku', 'Ortiz', 'Rafa', 'Cortijo', 'Huevo', 'España'].map(x => x[0]).join(''), 'MORCHE');
assert.deepEqual(D.GAME.phases.map(f => f.photo), ['a1', 'r1', 'a2']);
assert.deepEqual(D.MISSIONS.filter(m => m.type === 'sorpresa').map(m => m.id).sort(), ['r2', 'x1', 'x2', 'x3', 'x4', 'x5']);
for (const l of D.LOCKS) assert.deepEqual(D.CLUES.filter(c => c.lock === l.id).map(c => c.won || 'r' + c.rescue), [1, 2, 'r2', 'r1']);
assert.deepEqual([...new Set(D.MESSAGES.map(x => x.step))], [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
for (const x of D.MESSAGES) assert(!/\d:\d\d|tregua|relámpago|compra|vende|sabotaje|intentos|buzón|central/i.test(x.text), x.id);

const [l1, l2, l3] = D.LOCKS;
for (const [l, ok, ko] of [
  [l1, ['Morche', 'el MORCHE', 'En el morche!'], ['camama', 'málaga']],
  [l2, ['Moruno y Bayantol', 'byantolr, pinchito', 'LOBO TITÁN'], ['moruno', 'Fran y Bayantol', 'moruno bayantol fran rafa jose inma']],
  [l3, ['Paiba lleva tacones', 'paiba usa tacones en casa', 'PAIBA TACONES'], ['paiba lleva mocasines', 'lleva tacones']]
]) { ok.forEach(a => assert(G.lockMatches(l, a), a)); ko.forEach(a => assert(!G.lockMatches(l, a), a)); }

const partida = (...pasos) => pasos.flat().map(f => typeof f === 'function' ? f() : f);
const a = (...x) => () => ev(...x);
const paso = value => () => siguiente(value);
const foto = (agent, mission) => a(agent, 'mission', { mission, photo: 'data:image/jpeg;base64,x' });
const abre = (agent, lock, answer) => a(agent, 'lock', { lock, answer });
const pistas = (e, lock = 'l1') => { const s = G.derive(e); return ['orbita', 'nocturno'].map(k => G.cluesOf(k, lock, s).map(c => c.id)); };
const actividad = (agent, e) => G.activityFor(G.agentById(agent), G.derive(e)).filter(i => i.scope !== 'todos');

const fotos = partida(paso(1), foto('rafa', 'a1'), foto('fran', 'a1'), foto('ana', 'a1'));
assert.deepEqual(puntos(fotos), [20, 40]);
assert.deepEqual(pistas(fotos), [[], []], 'las pistas esperan al candado');
assert.deepEqual(pistas(partida(fotos, paso(2), paso(3))), [['c1a'], ['c1a']]);
assert.deepEqual(pistas(partida(paso(1), foto('rafa', 'a1'), paso(2), paso(3))), [[], ['c1a']]);
assert.deepEqual(puntos(partida(paso(1), paso(2), foto('rafa', 'a1'))), [0, 0], 'foto tardía');
assert.deepEqual(puntos(partida(foto('rafa', 'a1'))), [0, 0], 'antes de empezar');
assert.deepEqual(puntos(partida(paso(1), foto('rafa', 'r1'), foto('rafa', 'x1'))), [0, 0], 'foto de otro paso');
const quitada = partida(fotos, a('andrea', 'bonus', { target: 'nocturno', value: '-40' }), paso(2), paso(3));
assert.deepEqual([puntos(quitada), pistas(quitada)], [[20, 0], [['c1a'], ['c1a']]], 'quitar puntos no quita la pista');

const ORBITA = ['alejandro', 'ana', 'bayantol', 'fran', 'jose'], NOCTURNO = ['isa', 'moruno', 'inma', 'rafa'];
const contesta = (agentes, cuantas, q = 0) => agentes.flatMap(x => D.QUIZZES[q].questions.slice(0, cuantas).map(p => a(x, 'quiz', { ref: D.QUIZZES[q].id + '-' + p.id, value: p.answer[0] })));
const concurso = (...r) => partida(paso(1), paso(2), ...r, paso(3));
assert.deepEqual(puntos(concurso(contesta(ORBITA, 5))), [40, 0]);
assert.deepEqual(pistas(concurso(contesta(ORBITA, 5))), [['c1a'], []]);
assert.deepEqual(puntos(concurso(contesta(ORBITA, 2), contesta(NOCTURNO, 3))), [16, 24]);
assert.deepEqual(pistas(concurso(contesta(ORBITA, 2), contesta(NOCTURNO, 3))), [[], ['c1a']]);
assert.deepEqual([puntos(concurso(contesta(ORBITA, 1), contesta(NOCTURNO, 1))), pistas(concurso(contesta(ORBITA, 1), contesta(NOCTURNO, 1)))], [[8, 8], [['c1a'], ['c1a']]], 'empate con distinto número de agentes');
assert.deepEqual([puntos(concurso()), pistas(concurso())], [[0, 0], [[], []]], 'sin aciertos no hay pista');
assert.deepEqual(puntos(partida(paso(1), paso(2), contesta(ORBITA, 5))), [0, 0], 'puntúa al cerrar');
assert.deepEqual(puntos(partida(paso(1), contesta(ORBITA, 5), paso(2), paso(3), contesta(NOCTURNO, 5), paso(4))), [0, 0], 'respuestas fuera de su paso');
const cambia = concurso(contesta(['ana'], 1), a('ana', 'quiz', { ref: 'q1-a', value: 'rafa' }));
assert.deepEqual(puntos(cambia), [0, 0], 'vale la última respuesta');
const ambos = partida(paso(1), foto('ana', 'a1'), paso(2), contesta(ORBITA, 5), paso(3));
assert.deepEqual(pistas(ambos), [['c1a', 'c1b'], []], 'de menos a más reveladora');
assert.deepEqual(pistas(partida(ambos, paso(4)), 'l2'), [[], []], 'las pistas son del candado de su fase');

const candado = partida(paso(1), paso(2), paso(3));
assert.deepEqual(puntos(partida(candado, abre('ana', 'l1', 'x'), abre('inma', 'l1', 'morche'), abre('fran', 'l1', 'morche'))), [40, 100]);
assert.deepEqual(puntos(partida(candado, Array(5).fill(abre('ana', 'l1', 'x')), abre('ana', 'l1', 'morche'))), [50, 0]);
assert.deepEqual(puntos(partida(candado, abre('ana', 'l1', 'morche'), abre('ana', 'l1', 'morche'), abre('fran', 'l1', 'x'))), [100, 0], 'abierto ya no cambia');
assert.deepEqual(puntos(partida(paso(1), abre('ana', 'l1', 'morche'))), [0, 0], 'todavía no está activo');
assert.deepEqual(puntos(partida(candado, paso(4), paso(5), abre('ana', 'l1', 'morche'))), [100, 0], 'sigue abierto a intentos');
assert.deepEqual(puntos(partida(avanza(1, 10), abre('ana', 'l1', 'morche'), a('andrea', 'bonus', { target: 'orbita', value: '20' }))), [0, 0], 'al terminar no se puntúa');

const rescate = (clue, agent = 'andrea') => a(agent, 'info', { clue });
assert.deepEqual(pistas(partida(candado, rescate('c1f'))), [['c1f'], ['c1f']]);
assert.deepEqual(pistas(partida(candado, rescate('c1f'), rescate('c1f'), rescate('c1c'))), [['c1f', 'c1c'], ['c1f', 'c1c']]);
assert.deepEqual(pistas(partida(candado, rescate('c1c'))), [[], []], 'primero la menos reveladora');
assert.deepEqual(pistas(partida(candado, rescate('c1f', 'ana'), rescate('c1a'))), [[], []]);
assert.deepEqual(pistas(partida(paso(1), rescate('c1f'), paso(2), paso(3))), [[], []], 'solo con el candado activo');
assert.equal(G.nextRescue('l1', G.derive(partida(candado, rescate('c1f')))).id, 'c1c');
assert.equal(G.nextRescue('l1', G.derive(partida(candado, rescate('c1f'), rescate('c1c')))), undefined);
assert.deepEqual(puntos(partida(candado, rescate('c1f'))), [0, 0]);

const lanza = (ref, agent = 'andrea') => a(agent, 'flash', { ref });
assert.deepEqual(puntos(partida(candado, lanza('x1'), foto('ana', 'x1'), foto('rafa', 'x1'), foto('fran', 'x1'))), [40, 20]);
assert.deepEqual(pistas(partida(candado, lanza('x1'), foto('ana', 'x1'))), [[], []]);
assert.deepEqual(puntos(partida(candado, lanza('x1'), paso(4), foto('ana', 'x1'))), [0, 0], 'se cierra con el paso');
assert.deepEqual(puntos(partida(paso(1), lanza('x1'), foto('ana', 'x1'))), [0, 0]);
assert.deepEqual(puntos(partida(candado, lanza('x1', 'ana'), foto('ana', 'x1'))), [0, 0], 'solo la lanza Andrea');
assert.deepEqual(puntos(partida(candado, lanza('x1'), paso(4), paso(5), paso(6), lanza('x1'), foto('ana', 'x1'))), [0, 0], 'una vez cada una');
assert.deepEqual(puntos(partida(avanza(1, 9), abre('ana', 'l3', 'paiba tacones'), lanza('x5'), foto('ana', 'x5'))), [100, 0], 'x5 espera a las dos agencias');
assert.deepEqual(puntos(partida(avanza(1, 9), abre('ana', 'l3', 'paiba tacones'), abre('rafa', 'l3', 'paiba tacones'), lanza('x5'), foto('ana', 'x5'))), [140, 50]);

const secreta = (target = 'ana') => ev('moruno', 'mission', { mission: 'p-moruno', target });
const responde = (agent, m, value) => ev(agent, 'confirm', { ref: m.id, value });
const empieza = siguiente(1);
const m1 = secreta();
assert.deepEqual(puntos([empieza, m1]), [0, 0]);
assert.deepEqual(puntos([empieza, m1, responde('fran', m1, 'si')]), [0, 0], 'solo confirma el implicado');
assert.deepEqual(puntos([empieza, m1, responde('ana', m1, 'si')]), [0, 20]);
assert.deepEqual(puntos([empieza, m1, responde('andrea', m1, 'si')]), [0, 20], 'sin respuesta decide Andrea');
const niega = [empieza, m1, responde('ana', m1, 'no')];
assert.deepEqual([puntos(niega), G.derive(niega).pending.map(p => p.denied)], [[0, 0], [true]]);
assert.deepEqual(puntos([...niega, responde('ana', m1, 'si')]), [0, 0], 'el no de un rival pasa a Andrea');
assert.deepEqual(puntos([...niega, responde('andrea', m1, 'si')]), [0, 20]);
assert.deepEqual(puntos([...niega, secreta('fran')]), [0, 0]);
assert.equal(G.derive([...niega, secreta('fran')]).pending.length, 1, 'no se reenvía mientras decide Andrea');
const rechazada = [...niega, responde('andrea', m1, 'no')];
assert.deepEqual([puntos(rechazada), G.derive(rechazada).pending.length], [[0, 0], 0]);
const m2 = secreta('fran'), repetida = [...rechazada, m2, responde('fran', m2, 'si')];
assert.deepEqual(puntos(repetida), [0, 20], 'se puede volver a intentar');
const m3 = secreta('jose');
assert.deepEqual(puntos([...repetida, m3, responde('jose', m3, 'si'), responde('andrea', m2, 'si')]), [0, 20], 'nunca puntúa dos veces');
assert.equal(G.derive([empieza, secreta('inma')]).pending.length, 0, 'no vale un compañero');
assert.equal(G.derive([secreta()]).pending.length, 0, 'antes de empezar no cuenta');
const tarde = secreta();
assert.deepEqual(puntos([...avanza(1, 10), { ...tarde, ts: 1000 * ++n }]), [0, 0]);
const pendiente = [siguiente(1), secreta()];
assert.deepEqual(puntos([...pendiente, ...avanza(2, 10), responde('andrea', pendiente[1], 'si')]), [0, 20], 'Andrea puede resolverla con el expediente abierto');

const aviso = (agent, target) => a(agent, 'info', { target, answer: 'texto' });
assert.equal(actividad('ana', partida(paso(1), aviso('andrea', 'orbita'))).filter(i => i.text === 'texto' && i.scope === 'agencia').length, 1);
assert.equal(actividad('rafa', partida(paso(1), aviso('andrea', 'orbita'), aviso('ana', 'nocturno'))).filter(i => i.text === 'texto').length, 0);
assert.deepEqual(puntos(partida(paso(1), a('ana', 'bonus', { target: 'orbita', value: '20' }))), [0, 0]);
assert.deepEqual(puntos(partida(paso(1), a('andrea', 'bonus', { target: 'orbita', value: '20' }))), [20, 0]);
assert.deepEqual(puntos(partida(candado, a('ana', 'buy', { clue: 'c1a' }), a('ana', 'sabotage', { lock: 'l1' }))), [0, 0], 'acciones retiradas');

assert.deepEqual(actividad('ana', [empieza, m1]).map(i => i.scope), ['agente']);
assert.deepEqual(actividad('fran', [empieza, m1]), []);
assert.equal(actividad('fran', partida(paso(1), foto('ana', 'a1'))).filter(i => i.scope === 'agencia').length, 1, 'aviso de pista ganada');
assert.equal(actividad('rafa', partida(paso(1), foto('ana', 'a1'))).length, 0);
assert.equal(actividad('moruno', rechazada).length, 2, 'el agente sabe que lo negaron y qué decidió Andrea');

const sinIsa = () => ev('andrea', 'roster', { value: 'no' });
assert.deepEqual(puntos(partida(sinIsa, concurso(contesta(['alejandro', 'ana', 'bayantol', 'fran'], 5)))), [40, 0]);
const s = G.derive([sinIsa()]);
assert.deepEqual([s.team('orbita').length, s.team('nocturno').length, s.agencyOf('jose')], [4, 4, 'nocturno']);
assert(!G.secretMissionsOf(G.agentById('inma'), s).some(x => x.id === 'p-extra'));
for (const st of [s, G.derive([])]) {
  const max = k => st.team(k).reduce((t, x) => t + G.secretMissionsOf(x, st).length, 0);
  assert.equal(max('orbita'), max('nocturno'));
}
const entra = (agent, movil) => ev(agent, 'roster', { ref: 'entrada', value: movil });
const dentro = G.derive([entra('ana', 'm1'), entra('ana', 'm1'), entra('fran', 'm2'), entra('fran', 'm3')]).entradas;
assert.deepEqual([dentro.ana.size, dentro.fran.size, dentro.rafa], [1, 2, undefined]);
assert.equal(G.derive([entra('ana', 'no')]).isa, true, 'entrar no cambia quién juega');
assert.equal(G.objetivoByCode('obj3').id, 'andrea');
assert(D.AGENTS.every(x => x.role === 'objetivo' || !x.code), 'solo Andrea tiene código');

const falta = e => G.missing(G.derive(e));
assert.deepEqual(falta(partida(paso(1), foto('ana', 'a1'))), ['NOCTURNO']);
assert.deepEqual(falta(partida(paso(1), paso(2), contesta(ORBITA, 5), contesta(['isa', 'moruno', 'inma'], 5), contesta(['rafa'], 4))), ['Rafa']);
assert.deepEqual(falta(partida(candado, abre('rafa', 'l1', 'morche'))), ['ÓRBITA']);

const inicio = (ensayo, ...e) => G.startQuestion(G.derive(e), ensayo);
const jugando = [...ORBITA, ...NOCTURNO];
const entran = ids => ids.map(x => entra(x, 'm-' + x));
assert.match(inicio(false), /partida real.*no se puede deshacer/);
assert.match(inicio(false, ...entran(jugando.filter(x => !['ana', 'rafa'].includes(x)))), /No han entrado todavía: Ana, Rafa\./);
assert.match(inicio(false, ...entran(jugando)), /Han entrado todos\./);
assert.match(inicio(false, sinIsa(), ...entran(jugando.filter(x => x !== 'isa'))), /Han entrado todos\./, 'no se espera a Isa si no viene');
assert.match(inicio(true), /ensayo/);
assert.doesNotMatch(inicio(true), /partida real/);
console.log('Todo correcto');
