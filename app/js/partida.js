export const REAL = 'real';
export const REHEARSAL = 'ensayo';

export function selectGame(search) {
  const requested = new URLSearchParams(search).getAll('partida');
  if (!requested.length) return REAL;
  return requested.length === 1 && requested[0] === REHEARSAL ? REHEARSAL : null;
}

export const gameLink = (game, base, key) => `${base}${game === REHEARSAL ? '?partida=' + REHEARSAL : ''}#k=${key}`;

const RESTART = 'reinicio';
const runName = id => `${REHEARSAL}-${id}`;

export function requireRehearsal(game) {
  if (game !== REHEARSAL) throw new Error('Esto solo se puede hacer en un ensayo.');
}

export function restartRecord(game, id) {
  requireRehearsal(game);
  return { type: 'step', ref: RESTART, value: id, agent: 'andrea', agency: 'objetivo' };
}

export function currentRun(restarts) {
  const latest = restarts
    .filter(r => r.type === 'step' && r.ref === RESTART && typeof r.value === 'string' && /^[a-z0-9]{1,32}$/.test(r.value))
    .reduce((a, b) => !a || b.ts > a.ts || b.ts === a.ts && b.id > a.id ? b : a, null);
  return runName(latest ? latest.value : 'inicial');
}
