// Almacén de eventos del juego. Los eventos solo se añaden; nunca se editan ni se borran (las reglas lo impiden).
// Interfaz: add(evento) añade al historial abierto y restart() empieza otro ensayo.
// Avisa con onRun(historial) al abrir un historial y con onEvents(eventos) cada vez que cambia.
import { GAME } from './data.js';
import { REHEARSAL, currentRun, restartRecord } from './partida.js';

const CAMPOS = ['type', 'agency', 'agent', 'mission', 'clue', 'lock', 'answer', 'photo', 'ref', 'value', 'target'];
const limpiar = ev => Object.fromEntries(CAMPOS.filter(k => ev[k] !== undefined && ev[k] !== null).map(k => [k, ev[k]]));
const randomId = () => [...crypto.getRandomValues(new Uint8Array(8))].map(b => b.toString(16).padStart(2, '0')).join('');

export async function createStore(game, { onRun, onEvents, onError }) {
  const [{ collection, addDoc, onSnapshot, serverTimestamp }, { db, ready }] = await Promise.all([
    import('https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js'),
    import('./firebase.js')
  ]);
  const user = await ready;
  const historyOf = name => collection(db, 'partidas', name, 'eventos');
  const fail = err => { console.error('Firestore:', err); onError(err); };
  let run = null;
  let stopRun = () => {};

  function open(name) {
    if (name === run) return;
    stopRun();
    run = name;
    onRun(run);
    stopRun = onSnapshot(historyOf(run), snap => onEvents(toEvents(snap)), fail);
  }
  async function append(name, ev) {
    try { await addDoc(historyOf(name), { ...limpiar(ev), uid: user.uid, at: serverTimestamp() }); }
    catch (err) {
      console.error(err);
      throw new Error('No se pudo enviar. Revisa la conexión e inténtalo otra vez.');
    }
  }

  if (game === REHEARSAL) {
    onSnapshot(historyOf(REHEARSAL), { includeMetadataChanges: true }, snap => {
      if (!snap.metadata.fromCache && !snap.metadata.hasPendingWrites) open(currentRun(toEvents(snap)));
    }, fail);
  } else open(GAME.partida);

  return {
    add: ev => append(run, ev),
    restart: async () => append(REHEARSAL, restartRecord(game, randomId()))
  };
}

function toEvents(snap) {
  const confirmed = snap.docs.filter(d => !d.metadata.hasPendingWrites).map(d => d.data().at?.toMillis?.() ?? 0);
  const lastConfirmed = confirmed.reduce((a, b) => Math.max(a, b), 0);
  return snap.docs.map(d => {
    const data = d.data({ serverTimestamps: 'estimate' });
    const ts = data.at?.toMillis?.() ?? Date.now();
    return { ...data, id: d.id, ts: d.metadata.hasPendingWrites ? Math.max(ts, lastConfirmed + 1) : ts };
  });
}
