// CONTENIDO DE EJEMPLO.
// Todo lo marcado como [EJEMPLO] se sustituirá con lo que salga del formulario.
// En la versión final este contenido vivirá en la base de datos, no en el repositorio público.

export const GAME = {
  title: 'OPERACIÓN EXPEDIENTE ANDREA',
  start: '21:00',
  end: '00:00',
  truce: { from: '22:15', to: '23:00', label: 'TREGUA · CENA' },
  lockBonus: [100, 50],     // puntos al 1.º y 2.º en abrir cada candado
  failPenalty: 10,          // puntos que cuesta un intento fallido
  maxTries: 3               // intentos por candado y agencia
};

export const AGENCIES = {
  orbita:   { name: 'ÓRBITA',   motto: 'Lo vemos todo',  color: '#35e0c2' },
  nocturno: { name: 'NOCTURNO', motto: 'Nunca dormimos', color: '#ff5c8a' }
};

// code = lo que escribe cada uno para entrar. [EJEMPLO] equipos y nombres en clave.
export const AGENTS = [
  { id: 'alejandro', name: 'Alejandro', codename: 'HALCÓN',    agency: 'orbita',   code: 'H4LC' },
  { id: 'ana',       name: 'Ana',       codename: 'VÍBORA',    agency: 'orbita',   code: 'V1BR' },
  { id: 'bayantol',  name: 'Bayantol',  codename: 'TITÁN',     agency: 'orbita',   code: 'T1TN' },
  { id: 'fran',      name: 'Fran',      codename: 'CENTELLA',  agency: 'orbita',   code: 'C3NT' },
  { id: 'jose',      name: 'José',      codename: 'BÚHO',      agency: 'orbita',   code: 'B0HO' },
  { id: 'isa',       name: 'Isa',       codename: 'PANTERA',   agency: 'nocturno', code: 'P4NT' },
  { id: 'moruno',    name: 'Moruno',    codename: 'LOBO',      agency: 'nocturno', code: 'L0B0' },
  { id: 'inma',      name: 'Inma',      codename: 'MEDUSA',    agency: 'nocturno', code: 'M3DU' },
  { id: 'rafa',      name: 'Rafa',      codename: 'CUERVO',    agency: 'nocturno', code: 'CU3R' },
  { id: 'andrea',    name: 'Andrea',    codename: 'EL OBJETIVO', agency: null,     code: 'OBJ3', role: 'objetivo' }
];

// type: personal (solo la ve su agente) · agencia (la ve toda la agencia) · relampago (la primera agencia gana)
// proof: foto (hay que subir foto) · honor (basta con marcarla)
export const MISSIONS = [
  { id: 'a1', type: 'agencia', at: '21:10', proof: 'foto', points: 30,
    title: 'Foto de reconocimiento', text: '[EJEMPLO] Foto de toda la agencia posando como si fuera la portada de un disco.' },
  { id: 'a2', type: 'agencia', at: '21:40', proof: 'foto', points: 40,
    title: 'Vigilancia encubierta', text: '[EJEMPLO] Foto de un agente rival sosteniendo un objeto de cocina sin que se dé cuenta.' },
  { id: 'a3', type: 'agencia', at: '23:05', proof: 'foto', points: 40,
    title: 'Recreación histórica', text: '[EJEMPLO] Recread en foto el momento más mítico del grupo.' },
  { id: 'r1', type: 'relampago', at: '21:55', until: '22:05', proof: 'foto', points: 50,
    title: 'RELÁMPAGO: gafas de sol', text: '[EJEMPLO] Primera agencia en mandar una foto con 4 personas con gafas de sol.' },
  { id: 'r2', type: 'relampago', at: '23:20', until: '23:30', proof: 'foto', points: 50,
    title: 'RELÁMPAGO: brindis', text: '[EJEMPLO] Primera agencia en mandar una foto de un brindis con alguien de la agencia rival.' },
  // Misiones personales [EJEMPLO]: saldrán de muletillas, manías y bromas internas del formulario
  { id: 'p-alejandro', type: 'personal', agent: 'alejandro', at: '21:00', proof: 'honor', points: 20,
    title: 'Palabra clave', text: '[EJEMPLO] Consigue que alguien de NOCTURNO diga "pepinillo" sin que sospeche.' },
  { id: 'p-ana', type: 'personal', agent: 'ana', at: '21:00', proof: 'foto', points: 20,
    title: 'Retrato robot', text: '[EJEMPLO] Hazte un selfie con Andrea sin que se dé cuenta de que es una misión.' },
  { id: 'p-bayantol', type: 'personal', agent: 'bayantol', at: '21:00', proof: 'honor', points: 20,
    title: 'Interrogatorio', text: '[EJEMPLO] Descubre qué ha cenado hoy Rafa sin preguntárselo directamente.' },
  { id: 'p-fran', type: 'personal', agent: 'fran', at: '21:00', proof: 'honor', points: 20,
    title: 'Contrainteligencia', text: '[EJEMPLO] Haz que dos agentes de NOCTURNO choquen los cinco.' },
  { id: 'p-jose', type: 'personal', agent: 'jose', at: '21:00', proof: 'foto', points: 20,
    title: 'Objeto robado', text: '[EJEMPLO] Consigue una prenda de alguien de la agencia rival y hazle una foto.' },
  { id: 'p-isa', type: 'personal', agent: 'isa', at: '21:00', proof: 'honor', points: 20,
    title: 'Palabra clave', text: '[EJEMPLO] Consigue que alguien de ÓRBITA diga "submarino".' },
  { id: 'p-moruno', type: 'personal', agent: 'moruno', at: '21:00', proof: 'foto', points: 20,
    title: 'Pose oficial', text: '[EJEMPLO] Consigue una foto de Fran haciendo su pose de siempre.' },
  { id: 'p-inma', type: 'personal', agent: 'inma', at: '21:00', proof: 'honor', points: 20,
    title: 'Rumor', text: '[EJEMPLO] Haz circular un rumor falso y que llegue a oídos de Andrea.' },
  { id: 'p-rafa', type: 'personal', agent: 'rafa', at: '21:00', proof: 'honor', points: 20,
    title: 'Coartada', text: '[EJEMPLO] Convence a alguien de ÓRBITA de que llevas toda la noche sin hacer misiones.' }
];

// Cada candado se abre con una respuesta (se ignoran mayúsculas, tildes y espacios).
// fragment = el trozo del expediente que se revela al abrirlo.
export const LOCKS = [
  { id: 'l1', n: 'I',   name: 'El Origen',     at: '21:00', answer: 'ejemplo uno',
    question: '¿Dónde empezó todo?', fragment: '[EJEMPLO] Fragmento 1 del expediente: el lugar donde todo comenzó.' },
  { id: 'l2', n: 'II',  name: 'El Testigo',    at: '21:45', answer: 'ejemplo dos',
    question: '¿Quién estaba allí cuando ocurrió el incidente?', fragment: '[EJEMPLO] Fragmento 2: el testigo que lo vio todo.' },
  { id: 'l3', n: 'III', name: 'La Contraseña', at: '23:00', answer: 'ejemplo tres',
    question: 'La frase que lo abre todo.', fragment: '[EJEMPLO] Fragmento 3: la contraseña final.' }
];

// free: la reciben las dos agencias a esa hora. cost: hay que comprarla con puntos.
export const CLUES = [
  { id: 'c1a', lock: 'l1', cost: 20, text: '[EJEMPLO] Pista vaga sobre el origen.' },
  { id: 'c1b', lock: 'l1', cost: 40, text: '[EJEMPLO] Pista más clara sobre el origen.' },
  { id: 'c1c', lock: 'l1', cost: 80, text: '[EJEMPLO] Pista casi definitiva sobre el origen.' },
  { id: 'c1f', lock: 'l1', free: '22:00', text: '[EJEMPLO] Pista gratuita para las dos agencias.' },
  { id: 'c2a', lock: 'l2', cost: 20, text: '[EJEMPLO] "El testigo nunca llega a tiempo..."' },
  { id: 'c2b', lock: 'l2', cost: 40, text: '[EJEMPLO] "...pero siempre trae hielo."' },
  { id: 'c2c', lock: 'l2', cost: 80, text: '[EJEMPLO] Pista casi definitiva sobre el testigo.' },
  { id: 'c2f', lock: 'l2', free: '23:00', text: '[EJEMPLO] Pista gratuita sobre el testigo.' },
  { id: 'c3a', lock: 'l3', cost: 20, text: '[EJEMPLO] Pista vaga sobre la contraseña.' },
  { id: 'c3b', lock: 'l3', cost: 40, text: '[EJEMPLO] Pista más clara sobre la contraseña.' },
  { id: 'c3c', lock: 'l3', cost: 80, text: '[EJEMPLO] Pista casi definitiva sobre la contraseña.' },
  { id: 'c3f', lock: 'l3', free: '23:40', text: '[EJEMPLO] Pista gratuita sobre la contraseña.' }
];

// Mensajes programados. to: all · orbita · nocturno · id de agente
export const MESSAGES = [
  { id: 'm0', at: '21:00', to: 'all', from: 'LA AGENCIA',
    text: 'Bienvenido/a, agente. El Expediente Andrea ha sido cifrado con tres candados. Ábrelos antes de medianoche.' },
  { id: 'm1', at: '21:10', to: 'all', from: 'LA AGENCIA', text: 'Nueva misión de agencia disponible: Foto de reconocimiento.' },
  { id: 'm2', at: '21:45', to: 'all', from: 'ÚLTIMA HORA', text: 'Se ha detectado actividad en el Candado II. Ya podéis intentar abrirlo.' },
  { id: 'm3', at: '21:55', to: 'all', from: '⚡ RELÁMPAGO', text: 'Tenéis 10 minutos: primera agencia en mandar la foto se lleva 50 puntos.' },
  { id: 'm4', at: '22:15', to: 'all', from: 'LA AGENCIA', text: 'Tregua para cenar. Las misiones se pausan hasta las 23:00. Nadie ataca con la boca llena.' },
  { id: 'm5', at: '23:00', to: 'all', from: 'ÚLTIMA HORA', text: 'Fin de la tregua. El Candado III está activo. Queda una hora.' },
  { id: 'm6', at: '23:45', to: 'all', from: 'LA AGENCIA', text: 'Quince minutos para medianoche. Lo que no esté abierto, se quedará cerrado para siempre.' }
];
