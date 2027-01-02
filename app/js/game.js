// Motor del juego: reglas y cálculo del estado a partir de la lista de eventos.
import { GAME, AGENCIES, AGENTS, MISSIONS, LOCKS, CLUES, QUIZZES, MESSAGES } from './data.js';

const KINDS = ['photo', 'quiz', 'lock'];
export const LAST_STEP = 9;
export const FINAL_STEP = LAST_STEP + 1;
export function stepInfo(step) {
  if (step < 1 || step > LAST_STEP) return null;
  const phase = Math.ceil(step / KINDS.length), kind = KINDS[(step - 1) % KINDS.length];
  return { phase, kind, ref: GAME.phases[phase - 1][kind], minutes: GAME.minutes[kind] };
}
const lockStep = lockId => (GAME.phases.findIndex(p => p.lock === lockId) + 1) * KINDS.length;
export const lockActive = (lockId, s) => s.step >= lockStep(lockId);
export const wallTime = ts => new Date(ts).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });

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
export const quizOptions = q => q.options ? q.options.map(o => [o, o]) : AGENTS.map(a => [a.id, a.name]);
export const rivalOf = agency => Object.keys(AGENCIES).find(k => k !== agency);
const byId = (list, id) => list.find(x => x.id === id);
const perAgency = fn => Object.fromEntries(Object.keys(AGENCIES).map(k => [k, fn()]));

// ── Estado derivado ───────────────────────────────────
const SOLO_ANDREA = ['bonus', 'flash', 'info', 'roster'];
const HASTA_EL_FINAL = ['mission', 'lock', 'bonus', 'info', 'flash', 'quiz'];

export function derive(events) {
  const s = {
    isa: true,
    entradas: {},
    holders: {},
    step: 0, stepTs: 0, over: false,
    stepTimes: {},
    page: 0, pageTs: 0,
    points: perAgency(() => 0),
    done: {},
    pending: [],
    rejected: {},
    won: Object.fromEntries(LOCKS.map(l => [l.id, perAgency(() => 0)])),
    rescued: Object.fromEntries(LOCKS.map(l => [l.id, 0])),
    locks: Object.fromEntries(LOCKS.map(l => [l.id, perAgency(() => ({ tries: 0, fails: [], opened: false }))])),
    surprises: {},
    answers: {},
    quizResult: {},    // concurso -> {agencia: {hits, total, points}}
    guesses: {},       // frase del final -> {agente: autor}
    photos: [], feed: [], notices: []
  };
  // La lista de quién juega se aplica a toda la partida, sea cual sea el momento en que se marque.
  for (const ev of events) if (ev.type === 'roster' && ev.agent === 'andrea' && ev.ref !== 'entrada') s.isa = ev.value !== 'no';
  for (const ev of events) if (ev.type === 'roster' && ev.ref === 'entrada' && ev.value) (s.entradas[ev.agent] ||= new Set()).add(ev.value);
  s.agencyOf = id => { const a = agentById(id); return !a ? null : !s.isa && a.agencyNoIsa || a.agency; };
  s.players = AGENTS.filter(a => a.agency && (s.isa || a.id !== 'isa'));
  s.team = agency => s.players.filter(a => s.agencyOf(a.id) === agency);

  const say = (ts, text) => s.feed.push({ id: 'feed-' + s.feed.length, ts, text });
  const notify = notice => s.notices.push(notice);
  const award = (m, ev) => {
    const list = s.done[m.id] ||= [], points = GAME.missionPoints[m.type][list.length];
    list.push({ agency: ev.agency, agent: ev.agent, ts: ev.ts, photo: ev.photo, points });
    s.points[ev.agency] += points;
    if (ev.photo) s.photos.push({ src: ev.photo, agency: ev.agency, agent: ev.agent, mission: m.title, ts: ev.ts });
    say(ev.ts, m.type === 'personal'
      ? `${AGENCIES[ev.agency].name} ha completado una misión secreta (+${points})`
      : `${AGENCIES[ev.agency].name} completa «${m.title}» (+${points})`);
  };
  const winClue = (agency, ts) => {
    const l = byId(LOCKS, GAME.phases[stepInfo(s.step).phase - 1].lock), count = ++s.won[l.id][agency];
    notify({ id: `clue-${l.id}-${count}`, ts, scope: 'agencia', agency, from: '🔎 PISTA GANADA',
      text: `Tu agencia tiene una pista del Candado ${l.n}. Aparecerá en Candados cuando se active.` });
  };
  const closeQuiz = (q, ts) => {
    const res = s.quizResult[q.id] = {};
    for (const k of Object.keys(AGENCIES)) {
      const team = s.team(k), total = team.length * q.questions.length;
      const hits = q.questions.reduce((n, x) =>
        n + team.filter(a => x.answer.includes(s.answers[q.id + '-' + x.id]?.[a.id])).length, 0);
      const points = total ? Math.round(GAME.quizPoints * hits / total) : 0;
      s.points[k] += points;
      res[k] = { hits, total, points };
      say(ts, `${AGENCIES[k].name} suma ${points} puntos en «${q.title}»`);
    }
    for (const k of Object.keys(AGENCIES)) {
      const mine = res[k], other = res[rivalOf(k)];
      if (mine.hits && mine.hits * other.total >= other.hits * mine.total) winClue(k, ts);
    }
  };
  const advance = ts => {
    const info = stepInfo(s.step);
    if (info?.kind === 'quiz') closeQuiz(byId(QUIZZES, info.ref), ts);
    s.step++;
    s.stepTs = s.stepTimes[s.step] = ts;
    s.over = s.step === FINAL_STEP;
  };

  const all = events.map(e => ({ ...e, agency: s.agencyOf(e.agent) })).sort((a, b) => a.ts - b.ts);

  for (const ev of all) if (ev.type === 'roster' && ev.ref === 'entrada' && ev.value) s.holders[ev.value] = ev.agent;

  for (const ev of all) {
    const now = stepInfo(s.step);
    if (!now && HASTA_EL_FINAL.includes(ev.type)) continue;

    if (ev.type === 'step') {
      if (ev.ref === 'salto') continue;
      const n = Number(ev.value);
      if (ev.ref === 'juego') {
        if (ev.agent === 'andrea' && n === s.step + 1 && n <= FINAL_STEP) advance(ev.ts);
      } else if (s.over && n === s.page + 1) { s.page = n; s.pageTs = ev.ts; }
      continue;
    }

    if (SOLO_ANDREA.includes(ev.type)) {
      if (ev.agent !== 'andrea') continue;
      const target = AGENCIES[ev.target], n = Math.trunc(Number(ev.value)) || 0;
      if (ev.type === 'bonus' && target && Math.abs(n) <= 50) {
        s.points[ev.target] += n;
        say(ev.ts, `El Objetivo ${n < 0 ? 'quita' : 'da'} ${Math.abs(n)} puntos a ${target.name}${ev.answer ? ': ' + ev.answer : ''}`);
      }
      if (ev.type === 'info' && ev.clue) {
        const c = byId(CLUES, ev.clue);
        if (!c || !lockActive(c.lock, s) || nextRescue(c.lock, s) !== c) continue;
        s.rescued[c.lock]++;
        notify({ id: 'rescue-' + c.id, ts: ev.ts, scope: 'todos', from: `🔎 PISTA DEL CANDADO ${byId(LOCKS, c.lock).n}`, text: c.text, go: 'candados' });
      } else if (ev.type === 'info' && target && ev.answer) {
        notify({ id: 'info-' + ev.id, ts: ev.ts, scope: 'agencia', agency: ev.target, from: '📡 MENSAJE DE EL OBJETIVO', text: ev.answer });
      }
      if (ev.type === 'flash') {
        const m = byId(MISSIONS, ev.ref);
        if (!m || !canLaunch(m, s)) continue;
        s.surprises[m.id] = s.step;
        notify({ id: 'surprise-' + m.id, ts: ev.ts, scope: 'todos', from: '⚡ MISIÓN SORPRESA', text: `${m.title}: ${m.text}`, go: 'misiones' });
      }
      continue;
    }

    if (ev.type === 'confirm') {
      const p = s.pending.find(x => x.id === ev.ref);
      if (!p) continue;
      const decides = ev.agent === 'andrea';
      if (!decides && (ev.agent !== p.target || p.denied)) continue;
      if (ev.value !== 'si' && !decides) {
        p.denied = true;
        notify({ id: 'denied-' + p.id, ts: ev.ts, scope: 'agente', agent: p.agent, from: 'VERIFICACIÓN', text: `${agentById(p.target).codename} lo ha desmentido. Decide El Objetivo.`, go: 'misiones' });
        continue;
      }
      s.pending = s.pending.filter(x => x !== p);
      if (ev.value === 'si') award(byId(MISSIONS, p.mission), { ...p, ts: ev.ts });
      else {
        s.rejected[p.mission] = (s.rejected[p.mission] || 0) + 1;
        notify({ id: 'rejected-' + p.id, ts: ev.ts, scope: 'agente', agent: p.agent, from: 'VERIFICACIÓN', text: 'El Objetivo no da por buena tu misión secreta. Puedes volver a intentarlo.', go: 'misiones' });
      }
      continue;
    }

    if (ev.type === 'guess') { (s.guesses[ev.ref] ||= {})[ev.agent] = ev.value; continue; }

    const ag = AGENCIES[ev.agency];
    if (!ag) continue;

    if (ev.type === 'mission') {
      const m = byId(MISSIONS, ev.mission);
      if (!m) continue;
      const list = s.done[m.id] || [];
      if (m.type === 'personal') {
        if (list.length || m.agent !== ev.agent || s.pending.some(p => p.mission === m.id)
          || s.agencyOf(ev.target) !== rivalOf(ev.agency)) continue;
        s.pending.push({ id: ev.id, mission: m.id, agent: ev.agent, agency: ev.agency, target: ev.target, ts: ev.ts, denied: false });
        continue;
      }
      if (!ev.photo || !missionOpen(m, s) || list.some(d => d.agency === ev.agency)) continue;
      award(m, ev);
      if (m.type === 'fase') winClue(ev.agency, ev.ts);
    }

    if (ev.type === 'quiz' && now.kind === 'quiz' && String(ev.ref).startsWith(now.ref + '-')) (s.answers[ev.ref] ||= {})[ev.agent] = ev.value;

    if (ev.type === 'lock') {
      const l = byId(LOCKS, ev.lock);
      if (!l || !lockActive(l.id, s)) continue;
      const st = s.locks[l.id][ev.agency];
      if (st.opened) continue;
      st.tries++;
      if (lockMatches(l, ev.answer || '')) {
        const bonus = GAME.lockBonus[s.locks[l.id][rivalOf(ev.agency)].opened ? 1 : 0];
        st.opened = true;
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

export const missionOpen = (m, s) => m.type === 'sorpresa' ? !s.over && s.surprises[m.id] === s.step : stepInfo(s.step)?.ref === m.id;
export const surpriseReady = (m, s) => !m.afterLock || Object.values(s.locks[m.afterLock]).every(x => x.opened);
export const canLaunch = (m, s) => m.type === 'sorpresa' && !s.surprises[m.id] && stepInfo(s.step)?.kind === 'lock' && surpriseReady(m, s);
export const secretMissionsOf = (agent, s) => s.step ? MISSIONS.filter(m => m.type === 'personal' && m.agent === agent.id && (s.isa || !m.onlyIsa)) : [];
export const nextRescue = (lockId, s) => CLUES.find(c => c.lock === lockId && c.rescue === s.rescued[lockId] + 1);
export function cluesOf(agency, lockId, s) {
  if (!lockActive(lockId, s)) return [];
  const mine = CLUES.filter(c => c.lock === lockId);
  return [
    ...mine.filter(c => c.won <= s.won[lockId][agency]).sort((a, b) => a.won - b.won),
    ...mine.filter(c => c.rescue <= s.rescued[lockId]).sort((a, b) => a.rescue - b.rescue)
  ];
}
export function missing(s) {
  const info = stepInfo(s.step);
  if (!info) return [];
  if (info.kind === 'quiz') {
    const refs = byId(QUIZZES, info.ref).questions.map(x => info.ref + '-' + x.id);
    return s.players.filter(a => refs.some(r => !s.answers[r]?.[a.id])).map(a => a.name);
  }
  const ready = k => info.kind === 'lock' ? s.locks[info.ref][k].opened : (s.done[info.ref] || []).some(d => d.agency === k);
  return Object.keys(AGENCIES).filter(k => !ready(k)).map(k => AGENCIES[k].name);
}

export const heldAgents = s => new Set(Object.values(s.holders).filter(id => agentById(id)?.agency));
export function entryRecord(s, agent, device, rehearsal) {
  const recorded = rehearsal ? s.holders[device] === agent.id : agent.role === 'objetivo' || s.entradas[agent.id]?.has(device);
  return recorded ? null : { type: 'roster', ref: 'entrada', value: device, agent: agent.id, agency: s.agencyOf(agent.id) || 'objetivo' };
}

export function startQuestion(s, rehearsal) {
  if (rehearsal) return 'Esto es un ensayo: no cuenta. ¿Empezar para todos los móviles?';
  const absent = s.players.filter(a => !s.entradas[a.id]).map(a => a.name);
  return `Vas a empezar la partida real y no se puede deshacer. ${absent.length ? `No han entrado todavía: ${absent.join(', ')}.` : 'Han entrado todos.'} ¿Empezar para todos?`;
}

export function activityFor(agent, s) {
  const agency = s.agencyOf(agent.id);
  const visible = n => n.scope === 'todos' || n.scope === 'agencia' && n.agency === agency || n.scope === 'agente' && n.agent === agent.id;
  const asked = s.over ? [] : s.pending.filter(p => p.target === agent.id && !p.denied).map(p => ({
    id: 'ask-' + p.id, ts: p.ts, scope: 'agente', from: 'VERIFICACIÓN', go: 'misiones',
    text: `${agentById(p.agent).codename} dice que has participado en su misión. Confírmalo o desmiéntelo en Misiones.`
  }));
  return [
    ...MESSAGES.filter(m => m.step <= s.step).map(m => ({ id: m.id, ts: s.stepTimes[m.step], scope: 'todos', from: m.from, text: m.text })),
    ...asked, ...s.notices.filter(visible)
  ].map(i => ({ ...i, alert: true }))
    .concat(s.over ? [] : s.feed.map(f => ({ ...f, scope: 'todos', from: 'MARCADOR', alert: false })).reverse())
    .sort((a, b) => b.ts - a.ts);
}
export function winner(s) {
  const [a, b] = Object.keys(AGENCIES);
  return s.points[a] === s.points[b] ? null : s.points[a] > s.points[b] ? a : b;
}
