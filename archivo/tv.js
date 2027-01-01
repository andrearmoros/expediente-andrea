// Pantalla de la tele: marcador, fotos de las pruebas, teletipo y cuenta atrás.
import { GAME, AGENCIES, AGENTS, LOCKS, MISSIONS } from './data.js';
import { createStore } from './store.js';
import { derive, esc, agentById, visibleMessages, relampagoActive, nowMins, mins, gameOver, inTruce } from './game.js';

const $ = s => document.querySelector(s);
const store = createStore();
const keys = Object.keys(AGENCIES);
let state = null;
let lastFeed = 0;
let alertTimer = null;

function showAlert(html, color, ms = 6000) {
  const el = $('#alert');
  el.style.setProperty('--c', color || '#facc15');
  el.innerHTML = `<div class="box">${html}</div>`;
  el.classList.remove('hidden');
  clearTimeout(alertTimer);
  if (ms) alertTimer = setTimeout(() => el.classList.add('hidden'), ms);
}

function renderTeams() {
  keys.forEach((k, i) => {
    const a = AGENCIES[k];
    const el = $('#team-' + i);
    el.style.setProperty('--c', a.color);
    const locks = LOCKS.map(l => `<div class="${state.locks[l.id][k].opened ? 'on' : ''}">${l.n}</div>`).join('');
    const members = AGENTS.filter(x => x.agency === k).map(x => esc(x.codename)).join(' · ');
    el.innerHTML = `<h3>${esc(a.name)}</h3><div class="motto">${esc(a.motto)}</div>
      <div class="score">${state.points[k]}<small>PUNTOS DE INTELIGENCIA</small></div>
      <div class="locks">${locks}</div>
      <div class="members">${members}</div>`;
  });
}

function renderWall() {
  const photos = state.photos.slice(-6).reverse();
  const cells = [];
  for (let i = 0; i < 6; i++) {
    const p = photos[i];
    if (p) {
      const who = agentById(p.agent);
      cells.push(`<figure style="--c:${AGENCIES[p.agency].color}"><img src="${p.src}" alt="">
        <figcaption>${esc(p.mission)} · ${esc(who?.codename || '')}</figcaption></figure>`);
    } else {
      cells.push('<figure><div class="placeholder">ESPERANDO<br>INTELIGENCIA</div></figure>');
    }
  }
  $('#wall').innerHTML = cells.join('');
}

function renderTicker() {
  const msgs = visibleMessages(null).slice(-3).map(m => m.text);
  const feed = state.feed.slice(-6).map(f => f.text);
  const items = [...feed.reverse(), ...msgs.reverse()];
  const text = items.length ? items.map(esc).join('   ◆   ') : 'Sin novedades en el frente.';
  if ($('#ticker').dataset.t !== text) { $('#ticker').dataset.t = text; $('#ticker').innerHTML = text; }
}

function renderClock() {
  const left = mins(GAME.end) - nowMins();
  const notStarted = nowMins() < mins(GAME.start);
  if (left <= 0) { $('#countdown').textContent = '00:00'; $('#count-label').textContent = 'OPERACIÓN FINALIZADA'; return; }
  const h = Math.floor(left / 60), m = Math.floor(left % 60), s = Math.floor((left * 60) % 60);
  $('#countdown').textContent = h ? `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}` : `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  $('#count-label').textContent = notStarted ? `LA OPERACIÓN EMPIEZA A LAS ${GAME.start}` : inTruce() ? GAME.truce.label : 'PARA MEDIANOCHE';
}

function checkEvents() {
  // Alertas a pantalla completa cuando pasa algo gordo
  const fresh = state.feed.filter(f => f.ts > lastFeed);
  if (lastFeed && fresh.length) {
    const big = fresh.reverse().find(f => f.text.startsWith('🔓'));
    if (big) showAlert(esc(big.text), null, 7000);
  }
  if (state.feed.length) lastFeed = Math.max(lastFeed, ...state.feed.map(f => f.ts));
  else if (!lastFeed) lastFeed = 1;
}

let flashShown = new Set();
function checkFlash() {
  MISSIONS.filter(relampagoActive).forEach(m => {
    if (flashShown.has(m.id)) return;
    flashShown.add(m.id);
    showAlert(`⚡ RELÁMPAGO ⚡<small>${esc(m.text)}<br>Hasta las ${m.until}</small>`, '#facc15', 9000);
  });
}

function renderFinal() {
  const [a, b] = keys;
  const w = state.points[a] === state.points[b] ? null : (state.points[a] > state.points[b] ? a : b);
  const txt = w
    ? `${esc(AGENCIES[w].name)} SE HACE CON EL EXPEDIENTE<small>${state.points[a]} — ${state.points[b]}</small>`
    : `EMPATE TÉCNICO<small>El expediente queda bajo custodia compartida</small>`;
  showAlert(txt, w ? AGENCIES[w].color : '#facc15', 0);
  $('#alert').classList.add('final');
}

function render() {
  if (!state) return;
  renderTeams(); renderWall(); renderTicker(); renderClock(); checkFlash();
  if (gameOver()) renderFinal();
}

store.subscribe(evs => { state = derive(evs); checkEvents(); render(); });
setInterval(() => { renderClock(); checkFlash(); if (gameOver()) renderFinal(); }, 1000);
setInterval(render, 10000);
