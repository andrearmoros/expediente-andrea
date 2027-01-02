// Almacén de eventos del juego. Los eventos solo se añaden; nunca se editan ni se borran (las reglas lo impiden).
import { GAME } from './data.js';
import { REHEARSAL, currentRun, requireRehearsal, restartRecord } from './partida.js';

const CAMPOS = ['type', 'agency', 'agent', 'mission', 'clue', 'lock', 'answer', 'photo', 'ref', 'value', 'target'];
const limpiar = ev => Object.fromEntries(CAMPOS.filter(k => ev[k] !== undefined && ev[k] !== null).map(k => [k, ev[k]]));
const WRITE_TIMEOUT = 15000;
const randomId = () => [...crypto.getRandomValues(new Uint8Array(8))].map(b => b.toString(16).padStart(2, '0')).join('');

export async function createStore(game, { onRun, onEvents, onError }) {
  const [{ collection, doc, addDoc, onSnapshot, runTransaction, serverTimestamp, writeBatch }, { db, ready }] = await Promise.all([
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
  const stamped = ev => ({ ...limpiar(ev), uid: user.uid, at: serverTimestamp() });
  async function sending(write) {
    try { await write; }
    catch (err) {
      console.error(err);
      throw new Error('No se pudo enviar. Revisa la conexión e inténtalo otra vez.');
    }
  }
  const sendingInTime = write => Promise.race([
    sending(write),
    new Promise((_, reject) => setTimeout(reject, WRITE_TIMEOUT, new Error('No hay respuesta. Revisa la conexión: lo último que se envió puede llegar cuando vuelva.')))
  ]);

  if (game === REHEARSAL) {
    onSnapshot(historyOf(REHEARSAL), { includeMetadataChanges: true }, snap => {
      if (!snap.metadata.fromCache) open(currentRun(toEvents(snap)));
      else if (!run) fail(new Error('offline'));
    }, fail);
  } else open(GAME.partida);

  return {
    add: ev => sending(addDoc(historyOf(run), stamped(ev))),
    async simulate(evs) {
      requireRehearsal(game);
      const batch = writeBatch(db), history = historyOf(run);
      for (const ev of evs) batch.set(doc(history), stamped(ev));
      await sendingInTime(batch.commit());
    },
    async restart() {
      const record = stamped(restartRecord(game, randomId()));
      const target = doc(historyOf(REHEARSAL));
      await sendingInTime(runTransaction(db, async tx => { tx.set(target, record); }, { maxAttempts: 1 }));
    }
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
