// Motor del juego: reglas y cálculo del estado a partir de la lista de eventos.
import { GAME, AGENCIES, AGENTS, MISSIONS, LOCKS, CLUES, FAKES, QUIZZES, MESSAGES } from './data.js';
import { HORA } from './partida.js';

// ── Reloj ─────────────────────────────────────────────
// Minutos desde las 00:00 del día de la fiesta. Las horas antes de las 12:00 son ya del día siguiente.
export function mins(hhmm) {
  let [h, m] = hhmm.split(':').map(Number);
  if (h < 12) h += 24;
  return h * 60 + m;
}
const loadedAt = Date.now();
// 00:00 del día de la fiesta, en hora real o simulada
const wallStart = () => HORA ? loadedAt - mins(HORA) * 60000 : new Date(GAME.date + 'T00:00:00').getTime();
export const wallMins = () => (Date.now() - wallStart()) / 60000;
const hhmm = m => { m = ((Math.floor(m) % 1440) + 1440) % 1440; return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); };
export const wallTime = ts => hhmm((ts - wallStart()) / 60000);

// Comienzo elegido por Andrea, en minutos desde las 00:00 del día de la fiesta. null = todavía no hay hora.
// Todo el contenido usa el horario base (GAME.start) y se desplaza la diferencia.
let startAt = null;
function readStart(events) {
  startAt = HORA ? mins(GAME.start) : null;            // en las pruebas con hora simulada, el horario base
  let last = -Infinity;
  for (const ev of events) {
    if (ev.type === 'flash' && ev.ref === 'inicio' && ev.agent === 'andrea' && ev.ts >= last && /^\d{1,4}$/.test(ev.value)) {
      last = ev.ts; startAt = Number(ev.value);
    }
  }
}
export const scheduled = () => startAt !== null;
const shift = () => startAt - mins(GAME.start);
const LEJOS = 3650 * 86400000;
const dayStart = () => scheduled() ? wallStart() + shift() * 60000 : Date.now() + LEJOS;
export const tsOf = at => dayStart() + mins(at) * 60000;
export const nowMins = () => (Date.now() - dayStart()) / 60000;   // en horario base
export const show = at => scheduled() ? hhmm(mins(at) + shift()) : '--:--';
export const showText = t => t.replace(/\{(\d\d:\d\d)\}/g, (_, at) => show(at));
export const clockText = () => wallTime(Date.now());
export const isOpen = at => nowMins() >= mins(at);
export const started = () => isOpen(GAME.start);
export const gameOver = () => isOpen(GAME.end);
export const inTruce = () => isOpen(GAME.truce.from) && !isOpen(GAME.truce.to);

// ── Utilidades ────────────────────────────────────────
const words = s => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').split(/[^a-z0-9]+/).filter(Boolean);
export function lockMatches(lock, answer) {
  const w = words(answer);
  return w.length <= lock.maxWords && lock.accept.every(group => group.some(x => w.includes(x)));
}
export function esc(s) {
  return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
export const agentById = id => AGENTS.find(a => a.id === id);
export const objetivoByCode = code => AGENTS.find(a => a.role === 'objetivo' && a.code === code.trim().toUpperCase());
export const rivalOf = agency => Object.keys(AGENCIES).find(k => k !== agency);
const byId = (list, id) => list.find(x => x.id === id);
const perAgency = fn => Object.fromEntries(Object.keys(AGENCIES).map(k => [k, fn()]));

// ── Estado derivado ───────────────────────────────────
const SOLO_ANDREA = ['bonus', 'flash', 'info', 'roster'];
const HASTA_EL_FINAL = ['mission', 'buy', 'lock', 'sabotage', 'bonus', 'info', 'flash', 'quiz'];

export function derive(events) {
  readStart(events);
  const s = {
    isa: true,
    entradas: {},
    points: perAgency(() => 0),
    done: {},          // missionId -> [{agency, agent, ts, photo}]
    pending: [],       // pruebas que esperan la confirmación de un rival
    rejected: {},      // missionId -> veces que un rival la ha desmentido
    bought: perAgency(() => new Set()),
    intel: perAgency(() => []),      // información recibida: sabotajes y lo que vende Andrea
    sabotaged: perAgency(() => new Set()),
    locks: Object.fromEntries(LOCKS.map(l => [l.id, perAgency(() => ({ tries: 0, fails: [], opened: false, rank: 0 }))])),
    flashes: {},       // relámpagos que ha lanzado Andrea: id -> hora
    answers: {},       // concurso/pregunta -> {agente: respuesta}
    quizResult: {},    // concurso -> {agencia: {hits, total, points}}
    guesses: {},       // frase del final -> {agente: autor}
    step: 0, stepTs: 0,
    photos: [], feed: []
  };
  // La lista de quién juega se aplica a toda la partida, sea cual sea el momento en que se marque.
  for (const ev of events) if (ev.type === 'roster' && ev.agent === 'andrea') s.isa = ev.value !== 'no';
  for (const ev of events) if (ev.type === 'roster' && ev.ref === 'entrada' && ev.value) (s.entradas[ev.agent] ||= new Set()).add(ev.value);
  s.agencyOf = id => { const a = agentById(id); return !a ? null : !s.isa && a.agencyNoIsa || a.agency; };
  s.players = AGENTS.filter(a => a.agency && (s.isa || a.id !== 'isa'));
  s.team = agency => s.players.filter(a => s.agencyOf(a.id) === agency);

  const say = (ts, text) => s.feed.push({ ts, text });
  const award = (m, ev) => {
    (s.done[m.id] ||= []).push({ agency: ev.agency, agent: ev.agent, ts: ev.ts, photo: ev.photo });
    s.points[ev.agency] += m.points;
    if (ev.photo) s.photos.push({ src: ev.photo, agency: ev.agency, agent: ev.agent, mission: m.title, ts: ev.ts });
    say(ev.ts, m.type === 'personal'
      ? `${AGENCIES[ev.agency].name} ha completado una misión secreta (+${m.points})`
      : `${AGENCIES[ev.agency].name} completa «${m.title}» (+${m.points})`);
  };

  const all = [...events].map(e => ({ ...e, agency: s.agencyOf(e.agent) }));
  for (const q of QUIZZES) if (isOpen(q.until)) all.push({ type: 'quizend', quiz: q, ts: tsOf(q.until) });
  all.sort((a, b) => a.ts - b.ts);
  const end = tsOf(GAME.end);

  for (const ev of all) {
    if (ev.ts >= end && HASTA_EL_FINAL.includes(ev.type)) continue;

    if (ev.type === 'quizend') {
      const q = ev.quiz;
      s.quizResult[q.id] = {};
      for (const k of Object.keys(AGENCIES)) {
        const team = s.team(k), total = team.length * q.questions.length;
        const hits = q.questions.reduce((n, x) =>
          n + team.filter(a => x.answer.includes(s.answers[q.id + '-' + x.id]?.[a.id])).length, 0);
        const points = total ? Math.round(GAME.quizPoints * hits / total) : 0;
        s.points[k] += points;
        s.quizResult[q.id][k] = { hits, total, points };
        say(ev.ts, `${AGENCIES[k].name} suma ${points} puntos en «${q.title}»`);
      }
      continue;
    }

    if (SOLO_ANDREA.includes(ev.type)) {
      if (ev.agent !== 'andrea') continue;
      const target = AGENCIES[ev.target], n = Math.trunc(Number(ev.value)) || 0;
      if (ev.type === 'bonus' && target && Math.abs(n) <= 50) {
        s.points[ev.target] += n;
        say(ev.ts, `El Objetivo ${n < 0 ? 'quita' : 'da'} ${Math.abs(n)} puntos a ${target.name}${ev.answer ? ': ' + ev.answer : ''}`);
      }
      if (ev.type === 'info' && target && n >= 0 && n <= 100) {
        const c = byId(CLUES, ev.clue);
        s.points[ev.target] -= n;
        s.intel[ev.target].push({ id: ev.id, ts: ev.ts, lock: c?.lock || null, text: c ? c.text : ev.answer || '' });
        if (n) say(ev.ts, `${target.name} ha comprado información (−${n})`);
      }
      if (ev.type === 'flash') {
        const m = byId(MISSIONS, ev.ref);
        if (m?.manual && !s.flashes[m.id]) { s.flashes[m.id] = ev.ts; say(ev.ts, `⚡ RELÁMPAGO: ${m.title}`); }
      }
      continue;
    }

    if (ev.type === 'confirm') {
      const p = s.pending.find(x => x.id === ev.ref);
      if (!p || (ev.agent !== p.target && ev.agent !== 'andrea')) continue;
      s.pending = s.pending.filter(x => x !== p);
      if (ev.value === 'si') award(byId(MISSIONS, p.mission), { ...p, ts: ev.ts });
      else {
        s.rejected[p.mission] = (s.rejected[p.mission] || 0) + 1;
        say(ev.ts, `Desmentido: ${AGENCIES[p.agency].name} se queda sin los puntos de una misión secreta`);
      }
      continue;
    }

    if (ev.type === 'guess') { (s.guesses[ev.ref] ||= {})[ev.agent] = ev.value; continue; }
    if (ev.type === 'step') {
      const n = Number(ev.value);
      if (n === s.step + 1 && ev.ts >= end) { s.step = n; s.stepTs = ev.ts; }
      continue;
    }

    const ag = AGENCIES[ev.agency];
    if (!ag) continue;
    const rival = rivalOf(ev.agency);

    if (ev.type === 'mission') {
      const m = byId(MISSIONS, ev.mission);
      if (!m) continue;
      const list = s.done[m.id] || [];
      if (m.type === 'personal' && (list.length || m.agent !== ev.agent)) continue;
      if (m.type === 'relampago' && list.length) continue;
      if (m.type === 'agencia' && list.some(d => d.agency === ev.agency)) continue;
      if (m.proof === 'foto') { if (ev.photo) award(m, ev); continue; }
      if (s.pending.some(p => p.mission === m.id) || s.agencyOf(ev.target) !== rival) continue;
      s.pending.push({ id: ev.id, mission: m.id, agent: ev.agent, agency: ev.agency, target: ev.target, ts: ev.ts });
    }

    if (ev.type === 'quiz') (s.answers[ev.ref] ||= {})[ev.agent] = ev.value;

    if (ev.type === 'buy') {
      const c = byId(CLUES, ev.clue);
      if (!c?.cost || s.bought[ev.agency].has(c.id) || s.points[ev.agency] < c.cost) continue;
      s.bought[ev.agency].add(c.id);
      s.points[ev.agency] -= c.cost;
      say(ev.ts, `${ag.name} ha comprado información (−${c.cost})`);
    }

    if (ev.type === 'sabotage') {
      if (!FAKES[ev.lock] || s.sabotaged[ev.agency].has(ev.lock) || s.locks[ev.lock][rival].opened
        || s.points[ev.agency] < GAME.sabotageCost) continue;
      s.sabotaged[ev.agency].add(ev.lock);
      s.points[ev.agency] -= GAME.sabotageCost;
      s.intel[rival].push({ id: ev.id, ts: ev.ts, lock: ev.lock, text: FAKES[ev.lock] });
      say(ev.ts, `${ag.name} ha comprado información (−${GAME.sabotageCost})`);   // el rival no debe notarlo
    }

    if (ev.type === 'lock') {
      const l = byId(LOCKS, ev.lock);
      if (!l) continue;
      const st = s.locks[l.id][ev.agency];
      if (st.opened || st.tries >= GAME.maxTries) continue;
      st.tries++;
      if (lockMatches(l, ev.answer || '')) {
        st.opened = true;
        st.rank = 1 + Object.values(s.locks[l.id]).filter(x => x.opened && x !== st).length;
        const bonus = GAME.lockBonus[st.rank - 1] || 0;
        s.points[ev.agency] += bonus;
        say(ev.ts, `🔓 ${ag.name} ABRE EL CANDADO ${l.n} (+${bonus})`);
      } else {
        st.fails.push({ answer: ev.answer, agent: agentById(ev.agent).codename });
        s.points[ev.agency] -= GAME.failPenalty;
        say(ev.ts, `${ag.name} falla un intento en el Candado ${l.n} (−${GAME.failPenalty})`);
      }
    }
  }
  return s;
}

// ── Relámpagos ────────────────────────────────────────
// Los programados van con el reloj del juego; los de Andrea duran flashMinutes desde que los lanza.
export function flashInfo(m, s) {
  if (m.manual) {
    const ts = s.flashes[m.id];
    if (!ts) return { launched: false, active: false };
    const until = ts + GAME.flashMinutes * 60000;
    return { launched: true, active: Date.now() < until && !gameOver(), left: Math.ceil((until - Date.now()) / 60000), ts };
  }
  const launched = isOpen(m.at);
  return { launched, active: launched && !isOpen(m.until), left: Math.ceil(mins(m.until) - nowMins()), ts: tsOf(m.at) };
}
// Los relámpagos con afterLock esperan a que las dos agencias hayan resuelto ese candado.
export const flashAllowed = (m, s) => !m.afterLock ||
  Object.values(s.locks[m.afterLock]).every(x => x.opened || x.tries >= GAME.maxTries);

// ── Qué ve cada uno ───────────────────────────────────
export const visibleMessages = () => MESSAGES.filter(m => isOpen(m.at));
export function missionsFor(agent, s) {
  return MISSIONS.filter(m => {
    if (m.onlyIsa && !s.isa) return false;
    if (m.type === 'relampago') return flashInfo(m, s).launched;
    return isOpen(m.at) && (m.type !== 'personal' || m.agent === agent.id);
  });
}
export function winner(s) {
  const [a, b] = Object.keys(AGENCIES);
  return s.points[a] === s.points[b] ? null : s.points[a] > s.points[b] ? a : b;
}
