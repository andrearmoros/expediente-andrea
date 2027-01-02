// Pantalla del móvil: agentes y Andrea (El Objetivo).
import { GAME, AGENCIES, AGENTS, LOCKS, MISSIONS, QUIZZES, FINAL, clave, loadData } from './data.js';
import { createStore } from './store.js';
import { REHEARSAL, selectGame, gameLink } from './partida.js';
import { mountStrip } from './ensayo.js';
import { simulatedGuests } from './invitados.js';
import { batchesToLeave, startsOver } from './salto.js';
import {
  derive, esc, objetivoByCode, agentById, rivalOf, winner, wallTime, startQuestion,
  stepInfo, FINAL_STEP, lockActive, missionOpen, surpriseReady, canLaunch, secretMissionsOf, nextRescue, cluesOf, missing, activityFor,
  quizOptions, heldAgents, entryRecord
} from './game.js';

const $ = s => document.querySelector(s);

const game = selectGame(location.search);
const rehearsing = game === REHEARSAL;

let store = null;
let run = null;
let me = null;
let events = null;
let state = null;
let tab = 'misiones';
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
const sessionKey = () => `expediente-agente-${rehearsing ? REHEARSAL : GAME.partida}`;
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
  showStripPeople();
  const html = (rehearsing ? rehearsalPeople() : state.players).map(a => `<button class="btn name" data-agent="${a.id}">${esc(a.name)}${state.entradas[a.id] ? '<span>Ya ha entrado</span>' : ''}</button>`).join('');
  if (html === loginHtml) return;
  $('#login-names').innerHTML = loginHtml = html;
  $('#login-text').textContent = '¿Quién eres?';
}
$('#login-names').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  const a = agentById(b.dataset.agent);
  const question = rehearsing ? `¿Ensayar como ${a.name}? Este móvil lo recordará.` : enteredElsewhere(a.id)
    ? `${a.name} ya ha entrado en otro móvil. Si continúas, Andrea lo verá. ¿Seguro que eres ${a.name}?`
    : `¿Eres ${a.name}? Este móvil lo recordará toda la noche.`;
  if (!confirm(question)) return;
  localStorage.setItem(sessionKey(), a.id);
  enter(a);
});

const session = () => `${run}/${me?.id}`;
let registering = null;
let registered = null;
async function registerEntry() {
  const current = session();
  if (registering === run || registered === current) return;
  const entry = entryRecord(state, me, deviceId(), rehearsing);
  if (!entry) { registered = current; return; }
  const entryRun = registering = run;
  try { await store.add(entry); registered = current; }
  catch (err) { console.error(err); }
  finally { if (registering === entryRun) registering = null; }
  if (registered === current && current !== session()) refresh();
}

function enter(agent) {
  me = agent;
  if (isAndrea()) tab = 'control';
  $('#login').classList.add('hidden');
  $('#app').classList.remove('hidden');
  $('#badge').textContent = me.codename.replace(/^EL /, '')[0];
  $('#codename').textContent = isAndrea() ? me.codename : 'AGENTE ' + me.codename;
  clearView();
  if (run) loadSeen();
  refresh();
}

function rehearsalPeople() {
  const people = [...AGENTS.filter(a => a.role === 'objetivo'), ...(state || derive([])).players];
  return !me || people.includes(me) ? people : [...people, me];
}
const showStripPeople = () => strip?.showPeople(rehearsalPeople(), me);

function switchPerson(id) {
  const agent = agentById(id);
  if (!agent || agent === me) return;
  localStorage.setItem(sessionKey(), agent.id);
  resetScreen();
  enter(agent);
}

const heldNow = (earlier = {}) => heldAgents({ holders: { ...earlier, ...state.holders, [deviceId()]: me?.id } });

async function actAsGuests() {
  if (!state) return toast('CONECTANDO', 'Espera un momento y vuelve a pulsar.');
  const todo = simulatedGuests(state, heldNow());
  if (!todo.length) {
    const waiting = missing(state);
    return toast('INVITADOS SIMULADOS', `No les queda nada por hacer.${waiting.length ? ` Faltan: ${waiting.join(', ')}. No actúan por quien tiene un móvil.` : ''}`);
  }
  const current = run;
  try { await store.simulate(todo); }
  catch (err) { if (current === run) toast('ERROR DE TRANSMISIÓN', err.message); return; }
  if (current === run && !document.querySelector('.toast')) toast('INVITADOS SIMULADOS', 'Ya han hecho su parte.');
}

function refresh() {
  if (!events) return;
  if (!me) return renderLogin();
  render();
  showStripPeople();
  registerEntry();
}

function clearView() {
  lastHtml = '';
  $('#view').innerHTML = '<div class="empty">Conectando…</div>';
}

function resetScreen() {
  shownStep = pendingMission = null;
  document.querySelectorAll('.toast').forEach(t => t.remove());
  document.body.classList.remove('sending');
  unread.clear();
  clearView();
  window.scrollTo(0, 0);
}

function openRun(name) {
  const restarted = run !== null;
  run = name;
  events = state = null;
  loginHtml = '';
  $('#login-names').innerHTML = '';
  $('#login-text').textContent = 'Conectando…';
  resetScreen();
  if (!me) return;
  loadSeen();
  if (restarted) firstRun = false;
}

async function restartRehearsal() {
  try { await store.restart(); }
  catch (err) { toast('NO SE HA EMPEZADO DE NUEVO', err.message); }
}

const STEP_TIMEOUT = 15000;
async function until(ready) {
  const deadline = Date.now() + STEP_TIMEOUT;
  while (!ready()) {
    if (Date.now() > deadline) throw new Error('No llegan datos. Revisa la conexión e inténtalo otra vez.');
    await new Promise(resolve => setTimeout(resolve, 50));
  }
}

async function goToStep(target) {
  if (!state) return toast('CONECTANDO', 'Espera un momento y vuelve a elegir el paso.');
  const name = stepName(target), back = startsOver(state, target);
  if (!confirm(back
    ? `¿Ir a «${name}»? El ensayo empieza de nuevo en todos los móviles, se pierde lo que lleváis y los invitados simulados completan los pasos anteriores.`
    : `¿Llevar todos los móviles a «${name}»? Los invitados simulados completan los pasos que faltan.`)) return;
  const { holders } = state;
  strip.showProgress(`Yendo a «${name}»…`);
  try {
    if (back) {
      const previous = run;
      await store.restart();
      await until(() => run !== previous && state);
    }
    const current = run;
    const checkRun = () => { if (run !== current) throw new Error('Se ha empezado el ensayo de nuevo desde otro móvil.'); };
    while (state.step < target) {
      const { step } = state;
      strip.showProgress(`Yendo a «${name}»… Quedan ${target - step}`);
      for (const batch of batchesToLeave(state, heldNow(holders))) {
        checkRun();
        await store.simulate(batch);
      }
      await until(() => run !== current || state.step > step);
      checkRun();
    }
  } catch (err) { toast('NO SE HA LLEGADO AL PASO', err.message); }
  finally { strip.showProgress(''); }
}

async function connect() {
  try {
    store = await createStore(game, {
      onRun: openRun,
      onEvents(evs) { events = evs; refresh(); },
      onError() {
        if (me) toast('SIN CONEXIÓN', 'No se reciben datos. Recarga la página.');
        else $('#login-text').textContent = 'No se reciben datos. Recarga la página.';
      }
    });
  } catch (err) {
    console.error(err);
    const text = 'No hay conexión. Revisa internet y recarga la página.';
    $('#login-text').textContent = text;
    $('#view').innerHTML = `<div class="empty">${text}</div>`;
    return;
  }
  strip?.enable(Array.from({ length: FINAL_STEP }, (_, i) => [i + 1, stepName(i + 1)]));
  setInterval(refresh, 5000);
}

let seen = new Set();
let firstRun = true;
const seenKey = () => `expediente-vistos-${run}-${me.id}`;
function loadSeen() {
  const saved = localStorage.getItem(seenKey());
  seen = new Set(JSON.parse(saved || '[]'));
  firstRun = !saved;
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
  unread.add('actividad');
  fresh.forEach(i => i.go && unread.add(i.go));
}

// ── Pestañas ──────────────────────────────────────────
const unread = new Set();
const TABS = {
  final: ['▣', 'Expediente'], control: ['✦', 'Control'], misiones: ['◎', 'Misiones'], candados: ['⚿', 'Candados'], actividad: ['≡', 'Actividad']
};
const tabsNow = () => [
  ...(state.over ? ['final'] : []), ...(isAndrea() ? ['control'] : state.over ? [] : ['misiones']), 'candados', 'actividad'
];
const tabForStep = () => state.over ? 'final' : isAndrea() ? 'control' : stepInfo(state.step)?.kind === 'lock' ? 'candados' : 'misiones';
function renderNav() {
  const html = tabsNow().map(t => `<button data-tab="${t}" class="${t === tab ? 'on' : ''}">
    <span class="i">${TABS[t][0]}</span>${TABS[t][1]}${unread.has(t) && t !== tab ? '<span class="dot"></span>' : ''}</button>`).join('');
  if ($('#nav').innerHTML !== html) $('#nav').innerHTML = html;
}

// ── Render ────────────────────────────────────────────
let shownStep = null;
function render() {
  if (!me || !events) return;
  state = derive(events);
  const ag = AGENCIES[myAgency()];
  document.documentElement.style.setProperty('--accent', ag ? ag.color : '#facc15');
  $('#agency-line').textContent = ag ? `${ag.name} · ${me.name}` : `${me.name} · Bajo vigilancia`;
  $('#clock').textContent = wallTime(Date.now());
  // Al acabar se oculta el marcador: la agencia ganadora se anuncia al final del expediente
  const hide = state.over && state.page < steps().length - 1;
  $('#score').innerHTML = Object.keys(AGENCIES).map(k => `<div style="color:${AGENCIES[k].color}">${esc(AGENCIES[k].name)} <b>${hide ? '?' : state.points[k]}</b></div>`).join('');

  checkNew(activityFor(me, state).filter(i => i.alert));
  const view = $('#view');
  const active = view.contains(document.activeElement) && ['INPUT', 'SELECT'].includes(document.activeElement.tagName) ? document.activeElement : null;
  const stepChanged = shownStep !== state.step;
  shownStep = state.step;
  if (stepChanged && (!active || state.over)) tab = tabForStep();
  if (!tabsNow().includes(tab)) tab = tabForStep();
  unread.delete(tab);
  renderNav();

  const views = { final: viewFinal, misiones: viewMissions, control: viewControl, candados: viewLocks, actividad: viewActivity };
  const html = views[tab]();
  if (html === lastHtml || active && !stepChanged) return;
  const focused = active?.dataset.keep;
  const keep = [...view.querySelectorAll('[data-keep]')].map(x => [x.dataset.keep, x.value]);
  const opened = [...view.querySelectorAll('details[open]')].map(x => x.dataset.fold);
  view.innerHTML = lastHtml = html;
  for (const [k, val] of keep) { const x = view.querySelector(`[data-keep="${k}"]`); if (x && val) x.value = val; }
  for (const k of opened) view.querySelector(`[data-fold="${k}"]`)?.setAttribute('open', '');
  if (focused) view.querySelector(`[data-keep="${focused}"]`)?.focus({ preventScroll: true });
}

const KIND_NAMES = { photo: 'Foto', quiz: 'Concurso', lock: 'Candado' };
function stepName(step) {
  const info = stepInfo(step);
  return info ? `Fase ${info.phase} de ${GAME.phases.length} · ${KIND_NAMES[info.kind]}` : step === FINAL_STEP ? 'Apertura del expediente' : 'Esperando la señal de inicio';
}
function timerText() {
  const info = stepInfo(state.step);
  if (!info) return '';
  const left = Math.ceil(info.minutes - Math.max(0, Date.now() - state.stepTs) / 60000);
  return left > 0 ? `Quedan unos ${left} min` : 'Tiempo orientativo cumplido';
}
function header() {
  if (state.over) return '<div class="banner">LA OPERACIÓN HA TERMINADO</div>';
  return `<div class="banner step"><b>${stepName(state.step)}</b>${state.step ? `<br>${timerText()}` : ''}</div>`;
}
const empty = t => `<div class="empty">${t}</div>`;

// ── Misiones ──────────────────────────────────────────
function askCards(list) {
  return list.map(p => {
    const m = MISSIONS.find(x => x.id === p.mission);
    return `<div class="card ask"><div class="k"><span>Verificación</span><span>${esc(AGENCIES[p.agency].name)}</span></div>
      ${isAndrea() ? `<div class="tries">${p.denied ? `${esc(nameOf(p.target))} dice que es mentira. Decides tú.` : `${esc(nameOf(p.target))} todavía no ha contestado.`}</div>` : ''}
      <div class="t">${esc(agentById(p.agent).codename)} (${esc(nameOf(p.agent))}) asegura que, con ${p.target === me.id ? 'tu ayuda' : esc(nameOf(p.target))}:</div>
      <div class="x">${esc(m.claim)}</div>
      <div class="row"><button class="btn solid" data-confirm="${p.id}" data-v="si">Es verdad</button>
      <button class="btn" data-confirm="${p.id}" data-v="no">Es mentira</button></div></div>`;
  }).join('');
}

function missionCard(m) {
  const done = state.done[m.id] || [];
  const mine = done.find(d => d.agency === myAgency());
  const secret = m.type === 'personal', open = secret || missionOpen(m, state);
  const pend = state.pending.find(p => p.mission === m.id);
  const cls = ['card', mine && 'done', !open && !mine && 'lost', m.type === 'sorpresa' && 'flash', secret && 'secret'].filter(Boolean).join(' ');
  const kind = { personal: 'Solo para ti', fase: 'Foto de agencia', sorpresa: '⚡ Misión sorpresa' }[m.type];
  const points = mine ? mine.points : GAME.missionPoints[m.type][done.length];
  let action;
  if (mine) action = `<div class="tries">Completada por ${esc(agentById(mine.agent).codename)}</div>` + (mine.photo ? `<img class="proof" src="${mine.photo}" alt="">` : '');
  else if (!open) action = '<div class="tries">Cerrada: tu agencia no mandó la foto.</div>';
  else if (pend) action = `<div class="tries">${pend.denied ? `${esc(nameOf(pend.target))} lo ha desmentido. Decide El Objetivo.` : `Esperando a que ${esc(nameOf(pend.target))} lo confirme.`}</div>`;
  else if (m.proof === 'foto') action = `<div class="row"><button class="btn solid" data-photo="${m.id}">Enviar foto</button></div>
    <div class="tries">La primera agencia suma ${GAME.missionPoints[m.type][0]} y la segunda, ${GAME.missionPoints[m.type][1]}.${m.type === 'fase' ? ' Las dos ganan una pista al mandarla.' : ''}</div>`;
  else {
    const rivals = m.witness ? [agentById(m.witness)] : state.team(rivalOf(myAgency()));
    action = `<form class="row" data-mission="${m.id}"><select name="target" data-keep="t-${m.id}" required aria-label="Rival que lo confirma">
      ${rivals.length > 1 ? '<option value="">¿Quién lo confirma?</option>' : ''}${rivals.map(r => `<option value="${r.id}">${esc(r.name)}</option>`).join('')}</select>
      <button class="btn solid">Hecho</button></form>` +
      (state.rejected[m.id] ? '<div class="tries">El Objetivo no la ha dado por buena. Puedes volver a intentarlo.</div>' : '');
  }
  return `<div class="${cls}"><div class="k"><span>${kind}</span><span>+${points}</span></div>
    <div class="t">${esc(m.title)}</div><div class="x">${esc(m.text)}</div>${action}</div>`;
}

const missionById = id => MISSIONS.find(m => m.id === id);
const quizById = id => QUIZZES.find(q => q.id === id);
function currentChallenge() {
  const info = stepInfo(state.step);
  if (!info) return empty('Todavía nada. Andrea dará la señal.');
  if (info.kind === 'photo') return missionCard(missionById(info.ref));
  if (info.kind === 'quiz') return quizCard(quizById(info.ref));
  const surprises = MISSIONS.filter(m => m.type === 'sorpresa' && missionOpen(m, state));
  return surprises.map(missionCard).join('') + `<div class="card"><div class="x">Toca abrir el Candado ${LOCKS.find(l => l.id === info.ref).n}.</div>
    <button class="btn solid block" data-go="candados">Ir a Candados</button></div>`;
}
function pastChallenges() {
  const past = [];
  for (let step = 1; step < state.step; step++) {
    const info = stepInfo(step);
    if (info.kind === 'photo') past.push(missionCard(missionById(info.ref)));
    if (info.kind === 'quiz') past.push(quizCard(quizById(info.ref)));
    for (const m of MISSIONS) if (state.surprises[m.id] === step) past.push(missionCard(m));
  }
  return past.length ? `<details data-fold="past"><summary>Retos anteriores</summary>${past.reverse().join('')}</details>` : '';
}
function viewMissions() {
  const ask = state.pending.filter(p => p.target === me.id && !p.denied);
  return header() + (ask.length ? '<h2>Te piden confirmación</h2>' + askCards(ask) : '') +
    '<h2>Ahora</h2>' + currentChallenge() +
    '<h2>Tu misión secreta</h2>' + (secretMissionsOf(me, state).map(missionCard).join('') || empty('Todavía nada.')) + pastChallenges();
}

// ── Concurso ──────────────────────────────────────────
function quizCard(q) {
  const res = state.quizResult[q.id], closed = !!res;
  return `<div class="card"><div class="k"><span>${closed ? 'Concurso cerrado' : 'Concurso'}</span><span>Hasta +${GAME.quizPoints}</span></div>
    <div class="t">${esc(q.title)}</div><div class="x">${esc(q.intro)}</div>
    ${closed ? Object.keys(res).map(k => `<div class="rival">${agencyTag(k)}: ${res[k].hits} de ${res[k].total} aciertos (+${res[k].points})</div>`).join('')
      : '<div class="tries">Cuenta lo que contestéis todos. Puedes cambiar tu respuesta hasta que Andrea lo cierre. La agencia que más acierte gana una pista.</div>'}
    ${q.questions.map(x => {
      const ref = q.id + '-' + x.id, my = state.answers[ref]?.[me.id];
      return `<div class="q">${esc(x.text)}</div><div class="opts">${quizOptions(x).map(([v, t]) =>
        `<button class="opt ${my === v ? 'on' : ''} ${closed && x.answer.includes(v) ? 'good' : ''}" ${closed ? 'disabled' : ''} data-quiz="${ref}" data-v="${esc(v)}">${closed && x.answer.includes(v) ? '✓ ' : ''}${esc(t)}</button>`).join('')}</div>
        ${closed && x.reveal ? `<div class="tries">${esc(x.reveal)}</div>` : ''}`;
    }).join('')}</div>`;
}

// ── Candados y pistas ─────────────────────────────────
function viewLocks() {
  const mine = myAgency();
  const active = LOCKS.filter(l => lockActive(l.id, state)).reverse();
  return header() + [...active, ...LOCKS.filter(l => !active.includes(l))].map(l => {
    const head = label => `<div class="k"><span>Candado ${l.n}</span><span>${label}</span></div><div class="t">${esc(l.name)}</div>`;
    if (!lockActive(l.id, state)) {
      const won = mine ? state.won[l.id][mine] : 0;
      return `<div class="card lock closed">${head('🔒')}<div class="x">Se activa en la fase ${LOCKS.indexOf(l) + 1}.${won ? ` Tenéis ${won === 1 ? 'una pista guardada' : `${won} pistas guardadas`}.` : ''}</div></div>`;
    }
    const ask = `<div class="x">${esc(l.question)}</div>${l.steps ? `<ol class="steps">${l.steps.map(x => `<li>${esc(x)}</li>`).join('')}</ol>` : ''}`;
    const solution = state.over ? `<div class="fragment">Solución: ${esc(l.solution)}</div>` : '';
    if (!mine) {
      return `<div class="card lock">${head('')}${ask}<div class="fragment">Solución (solo la ves tú): ${esc(l.solution)}</div>` +
        Object.entries(state.locks[l.id]).map(([k, st]) => `<div class="rival">${agencyTag(k)}: ${st.opened ? 'abierto' : `cerrado, ${st.tries} ${st.tries === 1 ? 'respuesta probada' : 'respuestas probadas'}`}</div>${clueRows(k, l)}`).join('') + '</div>';
    }
    const rival = rivalOf(mine), st = state.locks[l.id][mine];
    const rivalTxt = state.locks[l.id][rival].opened ? `<div class="rival">${agencyTag(rival)} ya lo ha abierto</div>` : '';
    if (st.opened) return `<div class="card lock open">${head('🔓 Abierto')}<div class="fragment">${esc(l.fragment)}</div>${rivalTxt}${solution}</div>`;
    const fails = st.fails.slice(-8).map(f => `«${esc(f.answer)}» (${esc(f.agent)})`).join(', ');
    return `<div class="card lock">${head('🔒')}${ask}
      ${state.over ? solution : `<form class="row" data-lock="${l.id}">
        <input name="answer" data-keep="a-${l.id}" placeholder="Respuesta" autocomplete="off" maxlength="80" required><button class="btn solid">Probar</button></form>`}
      <div class="tries">${state.over ? 'Tu agencia no llegó a abrirlo.' : `Podéis probar las veces que queráis, pero cada fallo cuesta ${GAME.failPenalty} puntos.`}${fails ? '<br>Últimos fallos: ' + fails : ''}</div>
      ${rivalTxt}<h2>Pistas</h2>${clueRows(mine, l) || empty('Tu agencia no tiene ninguna todavía.')}</div>`;
  }).join('');
}
const clueRows = (agency, l) => cluesOf(agency, l.id, state).map(c => `<div class="clue"><div class="tx">${esc(c.text)}</div></div>`).join('');

const SCOPES = { todos: 'Para todos', agencia: 'Solo tu agencia', agente: 'Solo para ti' };
function viewActivity() {
  return header() + (activityFor(me, state).map(i => `<div class="msg ${i.scope}">
      <div class="h"><b>${esc(i.from)}</b> · ${wallTime(i.ts)} <span class="scope">${SCOPES[i.scope]}</span></div><div class="b">${esc(i.text)}</div></div>`).join('')
    || empty('Sin novedades todavía. Mantente atento/a.')) +
    '<h2>Fotos de la noche</h2>' +
    (state.photos.length ? `<div class="wall">${[...state.photos].reverse().map(p => `<figure><img src="${p.src}" alt="${esc(p.mission)}"><figcaption>${esc(p.mission)} · ${agencyTag(p.agency)}</figcaption></figure>`).join('')}</div>` : empty('Todavía no hay fotos.'));
}

// ── Control de Andrea ─────────────────────────────────
const agencyOptions = () => Object.entries(AGENCIES).map(([k, a]) => `<option value="${k}">${esc(a.name)} (${state.points[k]})</option>`).join('');
function stepCard() {
  const waiting = missing(state);
  return `<h2>Paso actual</h2><div class="card"><div class="t">${stepName(state.step)}</div>
    <div class="x">${state.step ? `${timerText()}. El tiempo es orientativo: nada se cierra hasta que pulses «Siguiente».` : 'Nadie verá ningún reto hasta que pulses «Siguiente».'}</div>
    ${state.step ? `<div class="tries">${waiting.length ? 'Faltan: ' + esc(waiting.join(', ')) : 'No falta nadie.'}</div>` : ''}
    <button class="btn solid block" data-next="${state.step + 1}">Siguiente</button>
    <div class="tries">Después: ${stepName(state.step + 1)}</div></div>`;
}
function accessCard() {
  const inside = state.players.filter(a => state.entradas[a.id]).length;
  const row = a => {
    const n = state.entradas[a.id]?.size || 0;
    return `<div class="access ${n > 1 ? 'twice' : n ? 'in' : ''}"><span>${esc(a.name)}</span><span>${n > 1 ? `⚠ Ha entrado en ${n} móviles` : n ? 'Ha entrado' : 'Falta'}</span></div>`;
  };
  return `<h2>Quién ha entrado (${inside} de ${state.players.length})</h2><div class="card">${state.players.map(row).join('')}
    ${rehearsing ? '<div class="tries">El enlace de ensayo enseña las soluciones y las misiones de todos. No lo mandes al grupo.</div>' : ''}
    <button class="btn block" data-share>${rehearsing ? 'Compartir enlace de ensayo' : 'Compartir enlace de jugadores'}</button></div>`;
}
async function shareLink() {
  if (rehearsing && !confirm('Este es el enlace de ENSAYO: enseña las soluciones y las misiones de todos. ¿Compartirlo?')) return;
  const url = gameLink(game, location.origin + location.pathname, clave);
  const title = rehearsing ? 'ENSAYO de Operación Expediente Andrea (enseña las soluciones)' : 'Operación Expediente Andrea';
  if (navigator.share) {
    try { await navigator.share({ title, url }); return; }
    catch (err) { if (err.name === 'AbortError') return; }
  }
  try { await navigator.clipboard.writeText(url); toast('ENLACE COPIADO', rehearsing ? 'Es el enlace de ensayo: enseña las soluciones.' : 'Pégalo en el grupo de los jugadores.'); }
  catch { prompt(rehearsing ? 'Copia el enlace de ensayo (enseña las soluciones):' : 'Copia el enlace de jugadores:', url); }
}
function rescueCard() {
  const rows = LOCKS.filter(l => lockActive(l.id, state) && !Object.values(state.locks[l.id]).every(x => x.opened)).reverse().map(l => {
    const c = nextRescue(l.id, state);
    return `<div class="clue"><div class="tx"><b>Candado ${l.n}</b><br>${c ? esc(c.text) : 'Ya has dado las dos.'}</div>${c ? `<button class="btn" data-rescue="${c.id}">Dar</button>` : ''}</div>`;
  }).join('');
  return `<h2>Pista de rescate</h2><div class="card"><div class="tries">Llega a las dos agencias a la vez.</div>${rows || empty('Disponible cuando haya un candado activo sin abrir.')}</div>`;
}
function surpriseCard() {
  const locked = stepInfo(state.step)?.kind === 'lock';
  const rows = MISSIONS.filter(m => m.type === 'sorpresa').map(m => {
    const label = missionOpen(m, state) ? 'En curso' : state.surprises[m.id] ? 'Usada' : 'Lanzar';
    return `<div class="clue"><div class="tx"><b>${esc(m.title)}</b><br>${esc(m.text)}${surpriseReady(m, state) ? '' : `<br><span class="tries">Disponible cuando las dos agencias abran el Candado ${LOCKS.find(l => l.id === m.afterLock).n}.</span>`}</div>
      <button class="btn" data-surprise="${m.id}" ${canLaunch(m, state) ? '' : 'disabled'}>${label}</button></div>`;
  }).join('');
  return `<h2>Misión sorpresa</h2><div class="card"><div class="tries">${locked ? 'Se cierra cuando pases al siguiente paso.' : 'Solo se pueden lanzar durante un candado.'}</div>${rows}</div>`;
}
function setupCards() {
  return accessCard() + `<h2>Isa</h2><div class="card"><div class="x">${state.isa ? 'Isa juega: 5 contra 4, y NOCTURNO tiene una misión extra.' : 'Isa no viene: José juega en NOCTURNO y sois 4 contra 4.'} Déjalo decidido antes de empezar.</div>
    <div class="row"><button class="btn" data-roster="${state.isa ? 'no' : 'si'}">${state.isa ? 'Isa no viene' : 'Isa sí viene'}</button></div></div>`;
}
function viewControl() {
  const decisions = state.pending.length ? '<h2>Misiones secretas por decidir</h2>' + askCards([...state.pending].sort((a, b) => b.denied - a.denied)) : '';
  if (state.over) return header() + (decisions || empty('No queda nada por decidir. Pasa las pantallas en Expediente.'));
  if (!state.step) return stepCard() + setupCards();
  return stepCard() + decisions + rescueCard() + surpriseCard() +
    `<h2>Enviar un mensaje</h2><form class="card" data-info><select name="target" data-keep="i-t" aria-label="Agencia">${agencyOptions()}</select>
      <input class="field" name="answer" data-keep="i-a" maxlength="180" placeholder="Verdad o mentira, tú decides" autocomplete="off" required>
      <button class="btn solid block">Enviar</button></form>
    <h2>Dar o quitar puntos</h2><form class="card" data-bonus><select name="target" data-keep="b-t" aria-label="Agencia">${agencyOptions()}</select>
      <select name="value" data-keep="b-v" aria-label="Puntos">${[10, 20, 40, -10, -20, -40].map(n => `<option value="${n}">${n > 0 ? '+' : ''}${n} puntos</option>`).join('')}</select>
      <input class="field" name="answer" data-keep="b-a" maxlength="80" placeholder="Motivo (lo verán todos)" autocomplete="off">
      <button class="btn solid block">Aplicar</button></form>`;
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
  const all = steps(), i = Math.min(state.page, all.length - 1), s = all[i];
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
  const since = Date.now() - (state.pageTs || state.stepTs);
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

let busy = null;
async function send(ev) {
  const current = session(), currentRun = run;
  if (!state || busy === current) return false;
  busy = current;
  try { await store.add({ ...ev, agent: me.id, agency: myAgency() || 'objetivo' }); return current === session(); }
  catch (err) { if (currentRun === run) toast('ERROR DE TRANSMISIÓN', err.message); return false; }
  finally { if (busy === current) busy = null; }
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
  if (d.go) { tab = d.go; render(); window.scrollTo(0, 0); }
  if (d.next && confirm(state.step ? `¿Pasar todos los móviles a «${stepName(Number(d.next))}»? El paso actual se cierra y no se puede volver atrás.` : startQuestion(state, rehearsing))) {
    if (await send({ type: 'step', ref: 'juego', value: d.next })) window.scrollTo(0, 0);
  }
  if (d.rescue && confirm('¿Dar esta pista a las dos agencias?')) await send({ type: 'info', clue: d.rescue });
  if (d.surprise && confirm(`¿Lanzar «${missionById(d.surprise).title}»? Estará abierta hasta que pases al siguiente paso.`)) await send({ type: 'flash', ref: d.surprise });
  if (d.roster && confirm(d.roster === 'no' ? '¿Seguro que Isa no viene? José pasará a NOCTURNO.' : '¿Isa viene? José volverá a ÓRBITA.')) await send({ type: 'roster', value: d.roster });
});

$('#view').addEventListener('change', e => {
  if (e.target.tagName !== 'SELECT') return;
  e.target.blur();
  render();
});

$('#view').addEventListener('submit', async e => {
  e.preventDefault();
  const f = e.target, d = f.dataset, v = Object.fromEntries(new FormData(f));
  document.activeElement?.blur();
  if (d.mission) {
    if (await send({ type: 'mission', mission: d.mission, target: v.target })) toast('PRUEBA ENVIADA', `Falta que ${nameOf(v.target)} lo confirme en su móvil.`);
  }
  if ('bonus' in d) {
    f.reset();
    if (await send({ type: 'bonus', target: v.target, value: v.value, answer: v.answer.trim() || undefined })) toast('HECHO', `${v.value} puntos para ${AGENCIES[v.target].name}.`);
  }
  if ('info' in d) {
    const answer = v.answer.trim();
    if (!answer) return toast('FALTA EL TEXTO', 'Escribe el mensaje.');
    f.reset();
    if (await send({ type: 'info', target: v.target, answer })) toast('ENVIADO', `Solo lo ve ${AGENCIES[v.target].name}.`);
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
    if (pendingMission !== m) return;
    if (await send({ type: 'mission', mission: m.id, photo })) {
      const entry = (state.done[m.id] || []).find(x => x.agency === myAgency());
      if (entry?.agent === me.id) toast('PRUEBA RECIBIDA', `+${entry.points} puntos para ${AGENCIES[myAgency()].name}`);
      else if (entry) toast('YA ESTABA HECHA', 'Alguien de tu agencia la ha mandado antes.');
      else toast('DEMASIADO TARDE', 'Ese reto ya se ha cerrado.');
    }
  } catch (err) { toast('ERROR', err.message); }
  finally { if (pendingMission === m) { document.body.classList.remove('sending'); pendingMission = null; } }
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
const strip = rehearsing ? mountStrip({ onPerson: switchPerson, onGuests: actAsGuests, onStep: goToStep, onRestart: restartRehearsal }) : null;
try {
  if (!game) throw new Error('Este enlace ya no es válido. Pide a Andrea el enlace actual.');
  await loadData();
  const code = rehearsing ? '' : new URLSearchParams(location.search).get('c') || '';
  const agent = objetivoByCode(code) || agentById(localStorage.getItem(sessionKey()) || '');
  if (agent) enter(agent); else $('#login').classList.remove('hidden');
  await connect();
} catch (err) {
  $('#login').classList.remove('hidden');
  $('#login-text').textContent = err.message;
}
