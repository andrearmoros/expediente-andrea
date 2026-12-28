// Conexión con Firebase (Firestore + autenticación anónima).
// Esta configuración es pública por diseño: lo que protege los datos son las reglas de firestore.rules.
import { initializeApp } from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js';
import { getAuth, signInAnonymously } from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js';
import { getFirestore } from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js';

const firebaseConfig = {
  apiKey: 'AIzaSyD4icihJiXeN1FJ4mro9G7keYlWqvTBn98',
  authDomain: 'expediente-andrea.firebaseapp.com',
  projectId: 'expediente-andrea',
  storageBucket: 'expediente-andrea.firebasestorage.app',
  messagingSenderId: '817712795234',
  appId: '1:817712795234:web:4709f07f1644435c37cb3b'
};

export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);

// Cada dispositivo entra como usuario anónimo; las reglas exigen estar autenticado.
export const ready = signInAnonymously(auth).then(cred => cred.user);
