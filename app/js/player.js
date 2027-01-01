// Pantalla del móvil: agentes y Andrea (El Objetivo).
import { GAME, AGENCIES, AGENTS, LOCKS, CLUES, MISSIONS, QUIZZES, FINAL, loadData } from './data.js';
import { createStore } from './store.js';
import { AGENTE, enlaceJugadores, partida } from './partida.js';
import {
  derive, esc, objetivoByCode, agentById, rivalOf, visibleMessages, missionsFor, flashInfo, flashAllowed,
  isOpen, started, inTruce, gameOver, clockText, mins, tsOf, winner,
  scheduled, show, showText, wallTime, wallMins
} from './game.js';

const $ = s => document.querySelector(s);

let store = null;
let me = null;
let events = null;
let state = null;
let tab = 'buzon';
let pendingMission = null;
let lastHtml = '';

const isAndrea = () => me.role === 'objetivo';
const myAgency = () => state.agencyOf(me.id);
const nameOf = id => agentById(id)?.name || id;
const agencyTag = k => `<span style="color:${AGENCIES[k].color}">${esc(AGENCIES[k].name)}</span>`;

// ── Sonido y vibración (se desbloquean con el primer toque) ──
let audio = null;
document.addEventListener('pointerdown', () => {
  try { audio ||= new (window.AudioContext || window.webkitAudioContext)(); audio.resume(); } catch {}
});
function beep() {
  if (navigator.vibrate) navigator.vibrate([120, 60, 120]);
  if (!audio) return;
  [880, 1320].forEach((f, i) => {
    const o = audio.createOscillator(), g = audio.createGain();
    o.frequency.value = f; o.type = 'square'; g.gain.value = 0.05;
    o.connect(g).connect(audio.destination);
    const t = audio.currentTime + i * 0.14;
    o.start(t); o.stop(t + 0.11);
  });
}
function toast(head, body) {
  document.querySelectorAll('.toast').forEach(t => t.remove());
  const el = document.createElement('div');
  el.className = 'toast';
  el.innerHTML = `<div class="h">${esc(head)}</div><div class="b">${esc(body)}</div>`;
  el.onclick = () => el.remove();
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 6000);
}

// ── Acceso ────────────────────────────────────────────
const sessionKey = () => `expediente-agente-${partida()}`;
function deviceId() {
  const key = 'expediente-movil';
  let id = localStorage.getItem(key);
  if (!id) {
    id = [...crypto.getRandomValues(new Uint8Array(8))].map(b => b.toString(16).padStart(2, '0')).join('');
    localStorage.setItem(key, id);
  }
  return id;
}
const enteredElsewhere = id => [...(state.entradas[id] || [])].some(d => d !== deviceId());

let loginHtml = '';
function renderLogin() {
  state = derive(events);
  const html = state.players.map(a => `<button class="btn name" data-agent="${a.id}">${esc(a.name)}${state.entradas[a.id] ? '<span>Ya ha entrado</span>' : ''}</button>`).join('');
  if (html === loginHtml) return;
  $('#login-names').innerHTML = loginHtml = html;
  $('#login-text').textContent = '¿Quién eres?';
}
$('#login-names').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  const a = agentById(b.dataset.agent);
  const question = enteredElsewhere(a.id)
    ? `${a.name} ya ha entrado en otro móvil. Si continúas, Andrea lo verá. ¿Seguro que eres ${a.name}?`
    : `¿Eres ${a.name}? Este móvil lo recordará toda la noche.`;
  if (!confirm(question)) return;
  localStorage.setItem(sessionKey(), a.id);
  enter(a);
});

let registering = false;
async function registerEntry() {
  if (isAndrea() || registering || state.entradas[me.id]?.has(deviceId())) return;
  registering = true;
  try { await store.add({ type: 'roster', ref: 'entrada', value: deviceId(), agent: me.id, agency: myAgency() }); }
  catch (err) { console.error(err); }
  finally { registering = false; }
}

function enter(agent) {
  me = agent;
  if (isAndrea()) tab = 'control';
  $('#login').classList.add('hidden');
  $('#app').classList.remove('hidden');
  $('#badge').textContent = me.codename.replace(/^EL /, '')[0];
  $('#codename').textContent = isAndrea() ? me.codename : 'AGENTE ' + me.codename;
  $('#view').innerHTML = '<div class="empty">Conectando con la central…</div>';
  const saved = localStorage.getItem(seenKey());
  seen = new Set(JSON.parse(saved || '[]'));
  firstRun = !saved;
  refresh();
}

function refresh() {
  if (!events) return;
  if (!me) return renderLogin();
  render();
  registerEntry();
}

async function connect() {
  try {
    store = await createStore(() => {
      if (me) toast('SIN CONEXIÓN', 'No se reciben datos. Recarga la página.');
      else $('#login-text').textContent = 'No se reciben datos. Recarga la página.';
    });
  } catch (err) {
    console.error(err);
    const text = 'No hay conexión con la central. Revisa internet y recarga la página.';
    $('#login-text').textContent = text;
    $('#view').innerHTML = `<div class="empty">${text}</div>`;
    return;
  }
  store.subscribe(evs => { events = evs; refresh(); });
  setInterval(refresh, 5000);
}

// ── Buzón y avisos ────────────────────────────────────
let seen = new Set();
let firstRun = true;
const seenKey = () => `expediente-vistos-${partida()}-${me.id}`;

function inbox() {
  const items = visibleMessages().map(m => ({ id: m.id, at: show(m.at), from: m.from, text: showText(m.text), ts: tsOf(m.at) }));
  for (const m of MISSIONS.filter(m => m.type === 'relampago')) {
    const f = flashInfo(m, state);
    if (f.launched) items.push({ id: 'flash-' + m.id, at: wallTime(f.ts), from: '⚡ RELÁMPAGO', text: `${m.title}: ${m.text} (+${m.points})`, ts: f.ts, go: 'misiones' });
  }
  for (const p of state.pending.filter(p => p.target === me.id)) {
    items.push({ id: 'ask-' + p.id, at: wallTime(p.ts), from: 'VERIFICACIÓN', text: `${agentById(p.agent).codename} dice que has participado en su misión. Confírmalo o desmiéntelo en Misiones.`, ts: p.ts, go: 'misiones' });
  }
  const mine = myAgency();
  if (mine) for (const i of state.intel[mine]) {
    items.push({ id: 'intel-' + i.id, at: wallTime(i.ts), from: '📡 INFORMACIÓN RECIBIDA', text: i.text, ts: i.ts });
  }
  return items.sort((a, b) => b.ts - a.ts);
}
function checkNew(items) {
  const fresh = items.filter(i => !seen.has(i.id));
  const first = firstRun;
  firstRun = false;
  if (!fresh.length) return;
  fresh.forEach(i => seen.add(i.id));
  localStorage.setItem(seenKey(), JSON.stringify([...seen]));
  if (first) return;
  toast(fresh[0].from, fresh[0].text);
  beep();
  unread.add('buzon');
  fresh.forEach(i => i.go && unread.add(i.go));
}

// ── Pestañas ──────────────────────────────────────────
const unread = new Set();
const TABS = {
  final: ['▣', 'Expediente'], buzon: ['✉', 'Buzón'], misiones: ['◎', 'Misiones'], control: ['✦', 'Control'],
  concurso: ['?', 'Concurso'], candados: ['⚿', 'Candados'], central: ['≡', 'Central']
};
const tabsNow = () => [
  ...(gameOver() ? ['final'] : []), 'buzon',
  ...(isAndrea() ? ['control'] : gameOver() ? [] : ['misiones', 'concurso']), 'candados', 'central'
];
function renderNav() {
  const html = tabsNow().map(t => `<button data-tab="${t}" class="${t === tab ? 'on' : ''}">
    <span class="i">${TABS[t][0]}</span>${TABS[t][1]}${unread.has(t) && t !== tab ? '<span class="dot"></span>' : ''}</button>`).join('');
  if ($('#nav').innerHTML !== html) $('#nav').innerHTML = html;
}

// ── Render ────────────────────────────────────────────
let wasOver = false;
function render() {
  if (!me || !events) return;
  state = derive(events);
  const ag = AGENCIES[myAgency()];
  document.documentElement.style.setProperty('--accent', ag ? ag.color : '#facc15');
  $('#agency-line').textContent = ag ? `${ag.name} · ${me.name}` : `${me.name} · Bajo vigilancia`;
  $('#clock').textContent = clockText();
  // Al acabar se oculta el marcador: la agencia ganadora se anuncia al final del expediente
  const hide = gameOver() && state.step < steps().length - 1;
  $('#score').innerHTML = Object.keys(AGENCIES).map(k => `<div style="color:${AGENCIES[k].color}">${esc(AGENCIES[k].name)} <b>${hide ? '?' : state.points[k]}</b></div>`).join('');

  checkNew(inbox());
  if (gameOver() && !wasOver) { tab = 'final'; lastHtml = ''; }
  wasOver = gameOver();
  if (!tabsNow().includes(tab)) tab = 'buzon';
  unread.delete(tab);
  renderNav();

  const views = { final: viewFinal, buzon: viewInbox, misiones: viewMissions, control: viewControl, concurso: viewQuiz, candados: viewLocks, central: viewCentral };
  const html = views[tab]();
  const v = $('#view');
  // No redibujar mientras alguien escribe o elige en un desplegable
  const active = document.activeElement;
  if (html === lastHtml || (active && ['INPUT', 'SELECT'].includes(active.tagName) && v.contains(active))) return;
  const keep = [...v.querySelectorAll('[data-keep]')].map(x => [x.dataset.keep, x.value]);
  v.innerHTML = lastHtml = html;
  for (const [k, val] of keep) { const x = v.querySelector(`[data-keep="${k}"]`); if (x && val) x.value = val; }
}

function header() {
  if (gameOver()) return '<div class="banner">LA OPERACIÓN HA TERMINADO</div>';
  if (inTruce()) return `<div class="banner">${esc(GAME.truce.label)} · Hasta las ${show(GAME.truce.to)}</div>`;
  if (!started()) return `<div class="banner">${scheduled() ? `La operación empieza a las ${show(GAME.start)}.` : 'Terminal conectada. Esperando la señal de inicio.'}</div>`;
  return '';
}
const empty = t => `<div class="empty">${t}</div>`;

function viewInbox() {
  const items = inbox();
  return header() + (items.map(i => `<div class="msg">
      <div class="h"><b>${esc(i.from)}</b> · ${esc(i.at)}</div><div class="b">${esc(i.text)}</div></div>`).join('')
    || empty('Sin mensajes todavía. Mantente atento/a.'));
}

// ── Misiones ──────────────────────────────────────────
function askCards(list) {
  return list.map(p => {
    const m = MISSIONS.find(x => x.id === p.mission);
    return `<div class="card ask"><div class="k"><span>Verificación</span><span>${esc(AGENCIES[p.agency].name)}</span></div>
      <div class="t">${esc(agentById(p.agent).codename)} (${esc(nameOf(p.agent))}) asegura que, con ${p.target === me.id ? 'tu ayuda' : esc(nameOf(p.target))}:</div>
      <div class="x">${esc(m.claim)}</div>
      <div class="row"><button class="btn solid" data-confirm="${p.id}" data-v="si">Es verdad</button>
      <button class="btn" data-confirm="${p.id}" data-v="no">Es mentira</button></div></div>`;
  }).join('');
}

function missionCard(m) {
  const mineK = myAgency();
  const done = state.done[m.id] || [];
  const mine = done.find(d => m.type === 'personal' ? d.agent === me.id : d.agency === mineK);
  const f = m.type === 'relampago' ? flashInfo(m, state) : null;
  const lost = f && !mine && (done.length || !f.active);
  const pend = state.pending.find(p => p.mission === m.id);
  const cls = ['card', mine && 'done', lost && 'lost', f && 'flash', m.type === 'personal' && 'secret'].filter(Boolean).join(' ');
  const kind = { personal: 'Solo para ti', agencia: 'Misión de agencia', relampago: f?.active ? `⚡ Quedan ${f.left} min` : '⚡ Relámpago' }[m.type];
  let action;
  if (mine) action = `<div class="tries">Completada por ${esc(agentById(mine.agent).codename)}</div>` + (mine.photo ? `<img class="proof" src="${mine.photo}" alt="">` : '');
  else if (lost) action = `<div class="tries">${done.length ? `Demasiado tarde: ${esc(AGENCIES[done[0].agency].name)} llegó antes.` : 'Tiempo agotado.'}</div>`;
  else if (pend) action = `<div class="tries">Esperando a que ${esc(nameOf(pend.target))} lo confirme.</div>`;
  else if (inTruce() && !f || gameOver()) action = '<div class="tries">En pausa.</div>';
  else if (m.proof === 'foto') action = `<div class="row"><button class="btn solid" data-photo="${m.id}">Enviar foto</button></div>`;
  else {
    const rivals = m.witness ? [agentById(m.witness)] : state.team(rivalOf(mineK));
    action = `<form class="row" data-mission="${m.id}"><select name="target" data-keep="t-${m.id}" required aria-label="Rival que lo confirma">
      ${rivals.length > 1 ? '<option value="">¿Quién lo confirma?</option>' : ''}${rivals.map(r => `<option value="${r.id}">${esc(r.name)}</option>`).join('')}</select>
      <button class="btn solid">Hecho</button></form>` +
      (state.rejected[m.id] ? '<div class="tries">Un rival lo ha desmentido. Puedes volver a intentarlo.</div>' : '');
  }
  return `<div class="${cls}"><div class="k"><span>${kind}</span><span>+${m.points}</span></div>
    <div class="t">${esc(m.title)}</div><div class="x">${esc(m.text)}</div>${action}</div>`;
}

function viewMissions() {
  const list = missionsFor(me, state);
  const of = t => list.filter(m => m.type === t);
  const flash = of('relampago').sort((a, b) => flashInfo(b, state).ts - flashInfo(a, state).ts);
  const ask = state.pending.filter(p => p.target === me.id);
  return header() + askCards(ask) +
    (flash.length ? '<h2>Relámpago</h2>' + flash.map(missionCard).join('') : '') +
    '<h2>Tu misión secreta</h2>' + (of('personal').map(missionCard).join('') || empty('Todavía nada.')) +
    '<h2>Misiones de agencia</h2>' + (of('agencia').reverse().map(missionCard).join('') || empty('Todavía nada.'));
}

// ── Concurso ──────────────────────────────────────────
function options(q) { return q.options ? q.options.map(o => [o, o]) : AGENTS.map(a => [a.id, a.name]); }
function viewQuiz() {
  const list = QUIZZES.filter(q => isOpen(q.at)).reverse();
  if (!list.length) return header() + empty(scheduled() ? `El primer concurso empieza a las ${show(QUIZZES[0].at)}.` : 'Todavía no hay concursos.');
  return header() + list.map(q => {
    const closed = isOpen(q.until);
    const res = state.quizResult[q.id];
    return `<h2>${esc(q.title)}</h2><div class="card"><div class="k"><span>${closed ? 'Cerrado' : `Hasta las ${show(q.until)}`}</span><span>Hasta +${GAME.quizPoints}</span></div>
      <div class="x">${esc(q.intro)}</div>
      ${closed ? Object.keys(res || {}).map(k => `<div class="rival">${agencyTag(k)}: ${res[k].hits} de ${res[k].total} aciertos (+${res[k].points})</div>`).join('')
        : '<div class="tries">Cuenta lo que contestéis todos. Puedes cambiar tu respuesta hasta que cierre.</div>'}
      ${q.questions.map(x => {
        const ref = q.id + '-' + x.id, my = state.answers[ref]?.[me.id];
        return `<div class="q">${esc(x.text)}</div><div class="opts">${options(x).map(([v, t]) =>
          `<button class="opt ${my === v ? 'on' : ''} ${closed && x.answer.includes(v) ? 'good' : ''}" ${closed ? 'disabled' : ''} data-quiz="${ref}" data-v="${esc(v)}">${closed && x.answer.includes(v) ? '✓ ' : ''}${esc(t)}</button>`).join('')}</div>
          ${closed && x.reveal ? `<div class="tries">${esc(x.reveal)}</div>` : ''}`;
      }).join('')}</div>`;
  }).join('');
}

// ── Candados y pistas ─────────────────────────────────
function viewLocks() {
  const mine = myAgency();
  return header() + LOCKS.map(l => {
    const head = i => `<div class="k"><span>Candado ${l.n}</span><span>${i}</span></div><div class="t">${esc(l.name)}</div>`;
    if (!isOpen(l.at)) return `<div class="card lock closed">${head('🔒')}<div class="x">${scheduled() ? `Se activa a las ${show(l.at)}.` : 'Inactivo.'}</div></div>`;
    const ask = `<div class="x">${esc(l.question)}</div>${l.steps ? `<ol class="steps">${l.steps.map(x => `<li>${esc(x)}</li>`).join('')}</ol>` : ''}`;
    const solution = gameOver() ? `<div class="fragment">Solución: ${esc(l.solution)}</div>` : '';
    if (!mine) {
      return `<div class="card lock">${head('')}${ask}<div class="fragment">Solución (solo la ves tú): ${esc(l.solution)}</div>` +
        Object.entries(state.locks[l.id]).map(([k, st]) => `<div class="rival">${agencyTag(k)}: ${st.opened ? 'abierto' : `cerrado, ${st.tries} de ${GAME.maxTries} intentos`}</div>`).join('') + '</div>';
    }
    const rival = rivalOf(mine), st = state.locks[l.id][mine];
    const rivalOpen = state.locks[l.id][rival].opened;
    const rivalTxt = rivalOpen ? `<div class="rival">${agencyTag(rival)} ya lo ha abierto</div>` : '';
    const sab = !rivalOpen && !gameOver() ? `<div class="clue"><div class="tx">${state.sabotaged[mine].has(l.id)
      ? `Sabotaje enviado a ${agencyTag(rival)}.</div>`
      : `Enviar una pista falsa a ${agencyTag(rival)}</div><button class="btn" data-sabotage="${l.id}" ${state.points[mine] < GAME.sabotageCost ? 'disabled' : ''}>${GAME.sabotageCost} pts</button>`}</div>` : '';
    if (st.opened) return `<div class="card lock open">${head('🔓 Abierto')}<div class="fragment">${esc(l.fragment)}</div>${rivalTxt}${solution}${sab}</div>`;
    const left = GAME.maxTries - st.tries;
    const fails = st.fails.map(f => `«${esc(f.answer)}» (${esc(f.agent)})`).join(', ');
    return `<div class="card lock">${head('🔒')}${ask}
      ${gameOver() ? solution : left > 0 ? `<form class="row" data-lock="${l.id}">
        <input name="answer" data-keep="a-${l.id}" placeholder="Respuesta" autocomplete="off" maxlength="80" required><button class="btn solid">Probar</button></form>`
        : '<div class="tries">Sin intentos. Este candado queda sellado para tu agencia.</div>'}
      <div class="tries">Intentos: ${left} de ${GAME.maxTries} · Cada fallo cuesta ${GAME.failPenalty} puntos${fails ? '<br>Fallidos: ' + fails : ''}</div>
      ${rivalTxt}${gameOver() ? '' : clueRows(l, mine) + sab}</div>`;
  }).join('');
}
function clueRows(l, mine) {
  const pts = state.points[mine];
  const intel = state.intel[mine].filter(i => i.lock === l.id).map(i => `<div class="clue"><div class="tx">📡 ${esc(i.text)}</div></div>`).join('');
  return '<h2>Pistas</h2>' + CLUES.filter(c => c.lock === l.id).map(c => {
    if (c.free ? isOpen(c.free) : state.bought[mine].has(c.id)) return `<div class="clue"><div class="tx">${esc(c.text)}</div></div>`;
    if (c.free) return `<div class="clue"><div class="tx hiddenclue">Gratis a las ${show(c.free)}</div></div>`;
    return `<div class="clue"><div class="tx hiddenclue">▓▓▓▓▓▓▓▓</div><button class="btn" data-buy="${c.id}" ${pts < c.cost ? 'disabled' : ''}>${c.cost} pts</button></div>`;
  }).join('') + intel;
}

// ── Central: actividad y fotos ────────────────────────
function viewCentral() {
  return header() + '<h2>Actividad</h2>' +
    (gameOver() ? empty('Archivo sellado hasta que acabe el expediente.') :
      [...state.feed].reverse().slice(0, 15).map(f => `<div class="feed"><span>${wallTime(f.ts)}</span>${esc(f.text)}</div>`).join('') || empty('Todo tranquilo. Demasiado.')) +
    '<h2>Fotos de la noche</h2>' +
    (state.photos.length ? `<div class="wall">${[...state.photos].reverse().map(p => `<figure><img src="${p.src}" alt="${esc(p.mission)}"><figcaption>${esc(p.mission)} · ${agencyTag(p.agency)}</figcaption></figure>`).join('')}</div>` : empty('Todavía no hay fotos.'));
}

// ── Control de Andrea ─────────────────────────────────
const agencyOptions = () => Object.entries(AGENCIES).map(([k, a]) => `<option value="${k}">${esc(a.name)} (${state.points[k]})</option>`).join('');
// Lo que pasa en la noche, con las horas ya calculadas
function timeline() {
  return [
    ...LOCKS.map(l => [l.at, `Candado ${l.n}`]),
    ...QUIZZES.map(q => [q.at, `Concurso: ${q.title} (hasta las ${show(q.until)})`]),
    ...MISSIONS.filter(m => m.at && m.type !== 'personal').map(m => [m.at, (m.type === 'relampago' ? 'Relámpago: ' : 'Foto de agencia: ') + m.title]),
    [GAME.start, 'Misiones secretas'], [GAME.truce.from, `Tregua (hasta las ${show(GAME.truce.to)})`], [GAME.end, 'Se abre el expediente']
  ].sort((a, b) => mins(a[0]) - mins(b[0]));
}
function startCard() {
  if (gameOver()) return '';
  const early = wallMins() < 720;     // antes del mediodía de la fiesta no se puede empezar por error
  return `<h2>Comienzo del juego</h2><div class="card"><div class="x">${!scheduled() ? 'Todavía no hay hora. Nadie verá nada hasta que la pongas o pulses «Empezar ahora».'
      : started() ? `Empezó a las ${show(GAME.start)} y acaba a las ${show(GAME.end)}.`
      : `Programado para las ${show(GAME.start)}. Acaba a las ${show(GAME.end)}. Puedes cambiarlo.`}</div>
    ${started() ? '' : `<div class="row"><button class="btn solid" data-now ${early ? 'disabled' : ''}>Empezar ahora</button></div>${early ? '<div class="tries">Se activa el día de la fiesta.</div>' : ''}`}
    <form data-start><label class="tries" for="start-time">${started() ? 'Cambiar la hora de comienzo' : 'O elige la hora'}</label>
      <input class="field" id="start-time" type="time" name="time" data-keep="start" required>
      <button class="btn block">${scheduled() ? 'Cambiar la hora' : 'Programar'}</button></form>
    ${scheduled() ? `<details><summary class="tries">Ver el horario de la noche</summary>${timeline().map(([at, t]) => `<div class="feed"><span>${show(at)}</span>${esc(t)}</div>`).join('')}</details>` : ''}</div>`;
}
function accessCard() {
  const inside = state.players.filter(a => state.entradas[a.id]).length;
  const row = a => {
    const n = state.entradas[a.id]?.size || 0;
    return `<div class="access ${n > 1 ? 'twice' : n ? 'in' : ''}"><span>${esc(a.name)}</span><span>${n > 1 ? `⚠ Ha entrado en ${n} móviles` : n ? 'Ha entrado' : 'Falta'}</span></div>`;
  };
  return `<h2>Quién ha entrado (${inside} de ${state.players.length})</h2><div class="card">${state.players.map(row).join('')}
    <button class="btn block" data-share>Compartir enlace de jugadores</button></div>`;
}
async function shareLink() {
  const url = enlaceJugadores();
  if (navigator.share) {
    try { await navigator.share({ title: 'Operación Expediente Andrea', url }); return; }
    catch (err) { if (err.name === 'AbortError') return; }
  }
  try { await navigator.clipboard.writeText(url); toast('ENLACE COPIADO', 'Pégalo en el grupo de los jugadores.'); }
  catch { prompt('Copia el enlace de jugadores:', url); }
}
function viewControl() {
  const flash = MISSIONS.filter(m => m.manual).map(m => {
    const f = flashInfo(m, state), ok = flashAllowed(m, state);
    return `<div class="clue"><div class="tx"><b>${esc(m.title)}</b><br>${esc(m.text)}${!ok ? '<br><span class="tries">Disponible cuando el Candado III esté resuelto.</span>' : ''}</div>
      <button class="btn" data-flash="${m.id}" ${f.launched || !ok || !started() || gameOver() ? 'disabled' : ''}>${f.active ? `${f.left} min` : f.launched ? 'Usado' : 'Lanzar'}</button></div>`;
  }).join('');
  return header() + (started() ? '' : accessCard()) + startCard() +
    (state.pending.length ? '<h2>Pendientes de confirmar</h2>' + askCards(state.pending) : '') +
    `<h2>Dar o quitar puntos</h2><form class="card" data-bonus><select name="target" data-keep="b-t" aria-label="Agencia">${agencyOptions()}</select>
      <select name="value" data-keep="b-v" aria-label="Puntos">${[10, 20, 30, -10, -20].map(n => `<option value="${n}">${n > 0 ? '+' : ''}${n} puntos</option>`).join('')}</select>
      <input class="field" name="answer" data-keep="b-a" maxlength="80" placeholder="Motivo (lo verán todos)" autocomplete="off">
      <button class="btn solid block">Aplicar</button></form>
    <h2>Vender información</h2><form class="card" data-info><select name="target" data-keep="i-t" aria-label="Agencia">${agencyOptions()}</select>
      <select name="clue" data-keep="i-c" aria-label="Información"><option value="">La escribo yo (verdad o mentira)</option>${CLUES.filter(c => c.cost && isOpen(LOCKS.find(l => l.id === c.lock).at)).map(c =>
        `<option value="${c.id}">${LOCKS.find(l => l.id === c.lock).n}: ${esc(c.text)}</option>`).join('')}</select>
      <input class="field" name="answer" data-keep="i-a" maxlength="180" placeholder="Texto, si lo escribes tú" autocomplete="off">
      <select name="value" data-keep="i-v" aria-label="Precio">${[0, 10, 20, 30, 50].map(n => `<option value="${n}">${n ? n + ' puntos' : 'Gratis'}</option>`).join('')}</select>
      <button class="btn solid block">Enviar</button></form>
    <h2>Lanzar un relámpago</h2><div class="card">${flash}</div>
    <h2>Isa</h2><div class="card"><div class="x">${state.isa ? 'Isa juega: 5 contra 4, y NOCTURNO tiene una misión extra.' : 'Isa no viene: José juega en NOCTURNO y sois 4 contra 4.'} Déjalo decidido antes de empezar.</div>
      <div class="row"><button class="btn" data-roster="${state.isa ? 'no' : 'si'}">${state.isa ? 'Isa no viene' : 'Isa sí viene'}</button></div></div>` +
    (started() ? accessCard() : '');
}

// ── Final ─────────────────────────────────────────────
// Todos los móviles van a la vez. Andrea pasa las pantallas; si no lo hace en 3 minutos, puede cualquiera.
function steps() {
  const here = id => state.isa || id !== 'isa';
  return [
    { t: 'twist' },
    ...FINAL.files.filter(f => here(f.agent)).map(f => ({ t: 'file', f })),
    ...FINAL.quotes.filter(q => here(q.author)).flatMap(q => [{ t: 'guess', q }, { t: 'reveal', q }]),
    { t: 'winner' }
  ];
}
const quoteRef = q => 'g-' + q.author;
function viewFinal() {
  const all = steps(), i = Math.min(state.step, all.length - 1), s = all[i];
  let body = '';
  if (s.t === 'twist') body = `<div class="dossier"><div class="stamp">DESCLASIFICADO</div><h1>${esc(FINAL.twist.title)}</h1><p>${esc(FINAL.twist.text)}</p></div>`;
  if (s.t === 'file') body = `<div class="dossier"><div class="stamp">FICHADO</div><h1>${esc(nameOf(s.f.agent))}</h1><dl>
      <dt>Alias</dt><dd>${esc(s.f.alias)}</dd><dt>Delito</dt><dd>${esc(s.f.crime)}</dd>
      <dt>Declaró</dt><dd>«${esc(s.f.phrase)}»</dd><dt>Veredicto del grupo</dt><dd>${esc(s.f.verdict)}</dd></dl></div>`;
  if (s.t === 'guess' || s.t === 'reveal') {
    const g = state.guesses[quoteRef(s.q)] || {};
    body = `<h2>¿Quién escribió esto en su ficha?</h2><div class="dossier"><p>«${esc(s.q.text)}»</p>${s.t === 'reveal' ? `<div class="stamp">${esc(nameOf(s.q.author).toUpperCase())}</div>` : ''}</div>`;
    if (s.t === 'guess') {
      body += isAndrea() ? empty(`Han contestado ${Object.keys(g).length} de ${state.players.length}.`)
        : `<div class="opts">${state.players.map(a => `<button class="opt ${g[me.id] === a.id ? 'on' : ''}" data-guess="${quoteRef(s.q)}" data-v="${a.id}">${esc(a.name)}</button>`).join('')}</div>`;
    } else {
      const ok = Object.entries(g).filter(([, v]) => v === s.q.author).map(([k]) => nameOf(k));
      body += empty(ok.length ? 'Lo han acertado: ' + esc(ok.join(', ')) + '.' : 'No lo ha acertado nadie.');
    }
  }
  if (s.t === 'winner') {
    const w = winner(state);
    body = `<div class="dossier"><div class="stamp">CASO CERRADO</div><h1>${w ? 'GANA ' + esc(AGENCIES[w].name) : 'EMPATE'}</h1>
      <p>${Object.keys(AGENCIES).map(k => `${esc(AGENCIES[k].name)}: ${state.points[k]} puntos`).join('\n')}</p>
      <p>${w ? 'El premio es la gloria. Y poder recordarlo siempre.' : 'Nadie se lleva la gloria. Repartidla.'}</p></div>
      ${state.pending.length ? empty('Aún hay misiones sin confirmar: el resultado puede cambiar.') : ''}`;
  }
  const since = Date.now() - (state.stepTs || tsOf(GAME.end));
  const last = i === all.length - 1;
  const next = last ? '' : isAndrea() || since > 180000 ? `<button class="btn solid block" data-step="${i + 1}">Siguiente</button>` : empty('El Objetivo pasa las páginas.');
  return (isAndrea() && !last && state.pending.length ? '<div class="banner">Hay misiones sin confirmar. Resuélvelas en Control antes de llegar al ganador.</div>' : '') +
    `<div class="tries">${i + 1} de ${all.length}</div>` + body + next;
}

// ── Acciones ──────────────────────────────────────────
$('#nav').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  tab = b.dataset.tab;
  document.activeElement?.blur();
  render();
  window.scrollTo(0, 0);
});

let busy = false;
async function send(ev) {
  if (busy) return false;
  busy = true;
  try { await store.add({ ...ev, agent: me.id, agency: myAgency() || 'objetivo' }); return true; }
  catch (err) { toast('ERROR DE TRANSMISIÓN', err.message); return false; }
  finally { busy = false; }
}

$('#view').addEventListener('click', async e => {
  const b = e.target.closest('button');
  if (!b || b.disabled) return;
  const d = b.dataset;
  if ('share' in d) await shareLink();
  if (d.photo) { pendingMission = MISSIONS.find(x => x.id === d.photo); $('#camera').value = ''; $('#camera').click(); }
  if (d.confirm) await send({ type: 'confirm', ref: d.confirm, value: d.v });
  if (d.quiz) await send({ type: 'quiz', ref: d.quiz, value: d.v });
  if (d.guess) await send({ type: 'guess', ref: d.guess, value: d.v });
  if (d.step) { if (await send({ type: 'step', value: d.step })) window.scrollTo(0, 0); }
  if (d.buy) {
    const c = CLUES.find(x => x.id === d.buy);
    if (confirm(`¿Gastar ${c.cost} puntos de tu agencia en esta pista?`)) await send({ type: 'buy', clue: c.id });
  }
  if (d.sabotage && confirm(`¿Gastar ${GAME.sabotageCost} puntos en mandar una pista falsa a la agencia rival?`)) await send({ type: 'sabotage', lock: d.sabotage });
  if (d.flash) {
    const m = MISSIONS.find(x => x.id === d.flash);
    if (confirm(`¿Lanzar «${m.title}»? Tendrán ${GAME.flashMinutes} minutos.`)) await send({ type: 'flash', ref: m.id });
  }
  if ('now' in d && confirm('¿Empezar el juego ahora mismo para todos?')) await setStart(Math.floor(wallMins()));
  if (d.roster && confirm(d.roster === 'no' ? '¿Seguro que Isa no viene? José pasará a NOCTURNO.' : '¿Isa viene? José volverá a ÓRBITA.')) await send({ type: 'roster', value: d.roster });
});

// Las reglas de Firebase no cambian: la hora viaja como un evento 'flash' con ref 'inicio'.
async function setStart(m) {
  if (await send({ type: 'flash', ref: 'inicio', value: String(m) })) toast('HORA FIJADA', `El juego empieza a las ${show(GAME.start)} y acaba a las ${show(GAME.end)}.`);
}

$('#view').addEventListener('submit', async e => {
  e.preventDefault();
  const f = e.target, d = f.dataset, v = Object.fromEntries(new FormData(f));
  document.activeElement?.blur();
  if (d.mission) {
    if (await send({ type: 'mission', mission: d.mission, target: v.target })) toast('PRUEBA ENVIADA', `Falta que ${nameOf(v.target)} lo confirme en su móvil.`);
  }
  if ('start' in d) {
    const m = mins(v.time);
    const aviso = started() ? 'El juego ya ha empezado. Los puntos se conservan, pero las pruebas se moverán a su nueva hora. '
      : m <= wallMins() ? 'Esa hora ya ha pasado, así que empezará ahora mismo con las primeras pruebas ya abiertas. ' : '';
    if (!confirm(`${aviso}¿Fijar el comienzo a las ${v.time}?`)) return;
    f.reset();
    await setStart(m);
  }
  if ('bonus' in d) {
    f.reset();
    if (await send({ type: 'bonus', target: v.target, value: v.value, answer: v.answer.trim() || undefined })) toast('HECHO', `${v.value} puntos para ${AGENCIES[v.target].name}.`);
  }
  if ('info' in d) {
    if (!v.clue && !v.answer.trim()) return toast('FALTA EL TEXTO', 'Escribe la información o elige una pista.');
    if (Number(v.value) > Math.max(0, state.points[v.target])) return toast('NO LES LLEGA', `${AGENCIES[v.target].name} tiene ${state.points[v.target]} puntos.`);
    f.reset();
    if (await send({ type: 'info', target: v.target, value: v.value, clue: v.clue || undefined, answer: v.clue ? undefined : v.answer.trim() })) toast('ENVIADO', `Solo lo ve ${AGENCIES[v.target].name}.`);
  }
  if (d.lock) {
    const answer = v.answer.trim(), l = LOCKS.find(x => x.id === d.lock);
    if (!answer || !confirm(`¿Probar «${answer}» en el Candado ${l.n}? Si fallas, tu agencia pierde ${GAME.failPenalty} puntos.`)) return;
    f.reset();
    if (!await send({ type: 'lock', lock: l.id, answer })) return;
    if (state.locks[l.id][myAgency()].opened) { toast('🔓 CANDADO ABIERTO', l.fragment); beep(); }
    else toast('ACCESO DENEGADO', 'Respuesta incorrecta.');
  }
});

$('#camera').addEventListener('change', async e => {
  const file = e.target.files[0], m = pendingMission;
  if (!file || !m) return;
  document.body.classList.add('sending');
  try {
    const photo = await compress(file);
    if (await send({ type: 'mission', mission: m.id, photo })) {
      const won = (state.done[m.id] || []).some(d => d.agency === myAgency());
      toast(won ? 'PRUEBA RECIBIDA' : 'DEMASIADO TARDE', won ? `+${m.points} puntos para ${AGENCIES[myAgency()].name}` : 'La otra agencia llegó antes.');
    }
  } catch (err) { toast('ERROR', err.message); }
  finally { document.body.classList.remove('sending'); pendingMission = null; }
});

// Reduce la foto a ~900 px y JPEG para que pese poco
function compress(file, max = 900, quality = 0.72) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const k = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(img.src);
      resolve(c.toDataURL('image/jpeg', quality));
    };
    img.onerror = () => reject(new Error('No se ha podido leer la foto.'));
    img.src = URL.createObjectURL(file);
  });
}

// ── Arranque ──────────────────────────────────────────
try {
  await loadData();
  const agent = objetivoByCode(new URLSearchParams(location.search).get('c') || '')
    || agentById(AGENTE || localStorage.getItem(sessionKey()) || '');
  if (agent) enter(agent); else $('#login').classList.remove('hidden');
  await connect();
} catch (err) {
  $('#login').classList.remove('hidden');
  $('#login-text').textContent = err.message;
}
