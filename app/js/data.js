// Carga y descifra el contenido del juego. Aquí no hay nada privado:
// el contenido está en contenido.enc y la clave viaja en el enlace (#k=...).
export let GAME, AGENCIES, AGENTS, MISSIONS, LOCKS, CLUES, FAKES, QUIZZES, MESSAGES, FINAL;
export let clave = null;

const KEY = 'expediente-clave';
const bytes = b64 => Uint8Array.from(atob(b64), c => c.charCodeAt(0));

export async function loadData() {
  const fromUrl = new URLSearchParams(location.hash.slice(1)).get('k');
  const key = fromUrl || localStorage.getItem(KEY);
  if (!key) throw new Error('Abre la aplicación desde el enlace que te mandaron.');
  const res = await fetch('contenido.enc', { cache: 'no-cache' });
  if (!res.ok) throw new Error('No se ha podido cargar el expediente. Revisa la conexión y recarga.');
  const raw = bytes((await res.text()).trim());
  let data;
  try {
    const k = await crypto.subtle.importKey('raw', bytes(key.replace(/-/g, '+').replace(/_/g, '/')), 'AES-GCM', false, ['decrypt']);
    const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: raw.slice(0, 12) }, k, raw.slice(12));
    data = JSON.parse(new TextDecoder().decode(plain));
  } catch { throw new Error('El enlace no es correcto. Pide que te lo manden otra vez.'); }
  localStorage.setItem(KEY, key);
  clave = key;
  ({ GAME, AGENCIES, AGENTS, MISSIONS, LOCKS, CLUES, FAKES, QUIZZES, MESSAGES, FINAL } = data);
}
