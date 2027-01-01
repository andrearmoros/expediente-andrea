// Almacén de eventos del juego. Interfaz: subscribe(fn), add(evento).
// Los eventos solo se añaden; nunca se editan ni se borran (las reglas lo impiden).
import { LOCAL, partida } from './partida.js';

const CAMPOS = ['type', 'agency', 'agent', 'mission', 'clue', 'lock', 'answer', 'photo', 'ref', 'value', 'target'];
const limpiar = ev => Object.fromEntries(CAMPOS.filter(k => ev[k] !== undefined && ev[k] !== null).map(k => [k, ev[k]]));

export async function createStore(onError = () => {}) {
  return LOCAL ? localStore() : firestoreStore(onError);
}

async function firestoreStore(onError) {
  const [{ collection, addDoc, onSnapshot, serverTimestamp }, { db, ready }] = await Promise.all([
    import('https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js'),
    import('./firebase.js')
  ]);
  const user = await ready;
  const ref = collection(db, 'partidas', partida(), 'eventos');
  let events = null;      // null hasta la primera respuesta del servidor
  const subs = new Set();
  onSnapshot(ref, snap => {
    const confirmed = snap.docs.filter(d => !d.metadata.hasPendingWrites).map(d => d.data().at?.toMillis?.() ?? 0);
    const lastConfirmed = confirmed.reduce((a, b) => Math.max(a, b), 0);
    events = snap.docs.map(d => {
      const data = d.data({ serverTimestamps: 'estimate' });
      const ts = data.at?.toMillis?.() ?? Date.now();
      return { ...data, id: d.id, ts: d.metadata.hasPendingWrites ? Math.max(ts, lastConfirmed + 1) : ts };
    });
    subs.forEach(fn => fn(events));
  }, err => { console.error('Firestore:', err); onError(err); });

  return {
    subscribe(fn) { subs.add(fn); if (events) fn(events); },
    async add(ev) {
      try { await addDoc(ref, { ...limpiar(ev), uid: user.uid, at: serverTimestamp() }); }
      catch (err) {
        console.error(err);
        throw new Error('No se pudo enviar. Revisa la conexión e inténtalo otra vez.');
      }
    }
  };
}

function localStore() {
  const KEY = 'expediente-local-' + partida();
  const read = () => JSON.parse(localStorage.getItem(KEY) || '[]');
  const subs = new Set();
  const emit = () => subs.forEach(fn => fn(read()));
  window.addEventListener('storage', e => { if (e.key === KEY) emit(); });
  return {
    subscribe(fn) { subs.add(fn); fn(read()); },
    async add(ev) {
      const evs = read();
      evs.push({ ...limpiar(ev), id: 'e' + evs.length, ts: Math.max(Date.now(), (evs.at(-1)?.ts || 0) + 1) });
      localStorage.setItem(KEY, JSON.stringify(evs));
      emit();
    }
  };
}
