// CONTENIDO REAL DEL JUEGO.
// Al hacer push a main se cifra y se publica solo. Para probarlo en local:  node cifrar.mjs

const GAME = {
  title: 'OPERACIÓN EXPEDIENTE ANDREA',
  date: '2027-01-03',
  phases: [
    { photo: 'a1', quiz: 'q1', lock: 'l1' },
    { photo: 'r1', quiz: 'q2', lock: 'l2' },
    { photo: 'a2', quiz: 'q3', lock: 'l3' }
  ],
  minutes: { photo: 5, quiz: 5, lock: 10 },
  missionPoints: { personal: [20], fase: [40, 20], sorpresa: [40, 20] },
  lockBonus: [100, 50],   // puntos al 1.º y 2.º en abrir cada candado
  failPenalty: 10,
  quizPoints: 40          // máximo por concurso, según la proporción de aciertos de la agencia
};

const AGENCIES = {
  orbita:   { name: 'ÓRBITA',   color: '#35e0c2' },
  nocturno: { name: 'NOCTURNO', color: '#ff5c8a' }
};

// agencyNoIsa = agencia si Isa no viene
const AGENTS = [
  { id: 'alejandro', name: 'Alejandro', codename: 'HALCÓN',   agency: 'orbita' },
  { id: 'ana',       name: 'Ana',       codename: 'VÍBORA',   agency: 'orbita' },
  { id: 'bayantol',  name: 'Bayantol',  codename: 'TITÁN',    agency: 'orbita' },
  { id: 'fran',      name: 'Fran',      codename: 'CENTELLA', agency: 'orbita' },
  { id: 'jose',      name: 'José',      codename: 'BÚHO',     agency: 'orbita', agencyNoIsa: 'nocturno' },
  { id: 'isa',       name: 'Isa',       codename: 'PANTERA',  agency: 'nocturno' },
  { id: 'moruno',    name: 'Moruno',    codename: 'LOBO',     agency: 'nocturno' },
  { id: 'inma',      name: 'Inma',      codename: 'MEDUSA',   agency: 'nocturno' },
  { id: 'rafa',      name: 'Rafa',      codename: 'CUERVO',   agency: 'nocturno' },
  { id: 'andrea',    name: 'Andrea',    codename: 'EL OBJETIVO', agency: null, code: 'OBJ3', role: 'objetivo' }
];

// type: personal · fase (la foto de cada fase) · sorpresa (la lanza Andrea durante un candado)
// proof: foto · rival (lo confirma en su móvil un agente rival; claim = lo que se le pregunta)
// witness: el único rival que puede confirmarlo · onlyIsa: solo existe si viene Isa
const MISSIONS = [
  { id: 'p-fran', type: 'personal', agent: 'fran', proof: 'rival', witness: 'inma',
    title: 'Reconciliación por el cubata', text: 'Consigue que Maku te diga «te quiero, Fran». No puedes pedírselo directamente ni contarle que es una misión.',
    claim: 'le has dicho «te quiero, Fran» sin que te lo pidiera' },
  { id: 'p-alejandro', type: 'personal', agent: 'alejandro', proof: 'rival',
    title: 'Detector de mentiras', text: 'Dices que sabes cuándo te mienten. Demuéstralo: pide a un rival dos verdades y una mentira y acierta la mentira a la primera.',
    claim: 'ha acertado tu mentira a la primera' },
  { id: 'p-ana', type: 'personal', agent: 'ana', proof: 'rival',
    title: 'Identidad falsa', text: 'Al estilo de tu etapa en MasterChef Junior: cuélale a un rival una anécdota inventada, con todo detalle, y que se la crea. Confiesa después.',
    claim: 'te ha colado una anécdota inventada y te la has creído' },
  { id: 'p-bayantol', type: 'personal', agent: 'bayantol', proof: 'rival',
    title: 'Señal acústica', text: 'Consigue que un rival cante contigo un trozo de «Mayor que yo 3». Tararear no cuenta.',
    claim: 'habéis cantado juntos un trozo de «Mayor que yo 3»' },
  { id: 'p-jose', type: 'personal', agent: 'jose', proof: 'rival',
    title: 'Memoria visual', text: 'Memoriza una mesa durante 20 segundos. Date la vuelta mientras un rival cambia tres cosas. Tienes que acertar al menos dos.',
    claim: 'ha acertado al menos dos de las tres cosas que cambiaste en la mesa' },
  { id: 'p-isa', type: 'personal', agent: 'isa', proof: 'rival', onlyIsa: true,
    title: 'La llamada del búho', text: 'Enseña a un rival a hacer el sonido del búho con las manos. Tiene que sonar de verdad.',
    claim: 'te ha enseñado a hacer el búho con las manos y te ha sonado' },
  { id: 'p-moruno', type: 'personal', agent: 'moruno', proof: 'rival',
    title: 'Contraseña de salida', text: 'Haz que un rival se despida de ti diciendo «adiós, blanca flor». No puedes decirlo tú primero.',
    claim: 'te has despedido con un «adiós, blanca flor»' },
  { id: 'p-inma', type: 'personal', agent: 'inma', proof: 'rival',
    title: 'Coreografía de distracción', text: 'Consigue que dos rivales bailen contigo «La laguna» a la vez, más exagerado de la cuenta. Lo confirma uno de los dos.',
    claim: 'habéis bailado «La laguna» con otro agente de tu agencia' },
  { id: 'p-rafa', type: 'personal', agent: 'rafa', proof: 'rival',
    title: 'Telequinesis', text: 'Mueve las orejas delante de dos rivales y consigue que lo intenten durante 10 segundos sin tocarse la cara. Lo confirma uno de los dos.',
    claim: 'te has pasado 10 segundos intentando mover las orejas' },
  { id: 'p-extra', type: 'personal', agent: 'inma', proof: 'rival', onlyIsa: true,
    title: 'Contraespionaje', text: 'Misión extra para compensar que sois uno menos: consigue que un rival te cuente cuál es su misión secreta.',
    claim: 'le has contado cuál es tu misión secreta' },

  { id: 'a1', type: 'fase', proof: 'foto',
    title: 'Rueda de reconocimiento', text: 'Foto de la agencia en fila contra la pared, como sospechosos de una comisaría. Cada uno con su peor cara. Si alguien no quiere salir, hace la foto.' },
  { id: 'a2', type: 'fase', proof: 'foto',
    title: 'Recreación histórica', text: 'Recread en una foto épica la pelea de todos contra todos en la playa. Si alguien no quiere salir, hace la foto.' },

  { id: 'r1', type: 'fase', proof: 'foto',
    title: 'Makuppe', text: 'Foto de 3 personas de tu agencia celebrando un gol con cara de Mbappé.' },
  { id: 'r2', type: 'sorpresa', proof: 'foto',
    title: 'Una cervecita, goñi', text: 'Foto de un brindis con dos rivales y cara de «mu wueno». Vale con cualquier bebida, también agua.' },

  { id: 'x1', type: 'sorpresa', proof: 'foto',
    title: 'Colonia de pingüinos', text: 'Foto de 3 personas de tu agencia andando como pingüinos en fila.' },
  { id: 'x2', type: 'sorpresa', proof: 'foto',
    title: 'Equilibrio', text: 'Foto de 3 personas de tu agencia a la pata coja y con un vaso en la cabeza. De plástico, por favor.' },
  { id: 'x3', type: 'sorpresa', proof: 'foto',
    title: 'Con el enemigo', text: 'Selfie con Andrea y dos rivales. Todos con cara de no fiarse de nadie.' },
  { id: 'x4', type: 'sorpresa', proof: 'foto',
    title: 'Patata', text: 'Foto de una patata. De las de verdad.' },
  { id: 'x5', type: 'sorpresa', afterLock: 'l3', proof: 'foto',
    title: 'Los tacones de Paiba', text: 'Foto de alguien de tu agencia con unos tacones o con los zapatos más altos de la casa.' }
];

// accept: tiene que aparecer una palabra de cada grupo. maxWords evita que escriban una lista de nombres.
const LOCKS = [
  { id: 'l1', n: 'I', name: 'El Origen', accept: [['morche']], maxWords: 4, solution: 'EL MORCHE',
    question: 'Seis preguntas. Quedaos con la inicial de cada respuesta y sabréis dónde.',
    steps: [
      'Cómo llama el grupo a la más impuntual',
      'De quién es el campo al que hay que ir una vez al mes',
      'Según el grupo, quién se duerme primero',
      'La otra casa de Fran, la que no está en la ciudad',
      'Lo que tiene Paiba y es «público»',
      'A quién visteis ganar el Mundial'
    ],
    fragment: 'FRAGMENTO 1 — «El sujeto fue visto en el Morche. No estaba solo: hay más implicados de los que pensábamos.»' },
  { id: 'l2', n: 'II', name: 'El Testigo', maxWords: 5, solution: 'MORUNO Y BAYANTOL',
    accept: [['moruno', 'morunillo', 'pinchito', 'lobo'], ['bayantol', 'bayantolr', 'byantol', 'byantolr', 'bayantols', 'antonito', 'antonio', 'titan']],
    question: 'Dos sabotajes contra CENTELLA siguen sin resolver: alguien le vació la piscina y alguien le rompió el ambientador del coche. Escribid los dos nombres.',
    fragment: 'FRAGMENTO 2 — «Los propios investigadores tienen antecedentes. Se recomienda ampliar la investigación.»' },
  { id: 'l3', n: 'III', name: 'La Contraseña', maxWords: 8, solution: 'PAIBA LLEVA TACONES',
    accept: [['paiba', 'paiper', 'pablo'], ['tacon', 'tacones']],
    question: 'La verdad que todo el grupo sabe sobre alguien que hoy no está. Tres palabras: quién, qué hace y con qué.',
    fragment: 'FRAGMENTO 3 — «El expediente nunca llevó un solo nombre. Al final de la noche lo entenderéis.»' }
];

const CLUES = [
  { id: 'c1a', lock: 'l1', won: 1, text: 'La palabra tiene 6 letras y es un sitio. Las respuestas van en orden.' },
  { id: 'c1b', lock: 'l1', won: 2, text: 'La primera respuesta es un apodo, no un nombre. La tercera es Rafa.' },
  { id: 'c1c', lock: 'l1', rescue: 2, text: 'M _ R _ H _' },
  { id: 'c1f', lock: 'l1', rescue: 1, text: 'Allí a José se le salió la rodilla.' },
  { id: 'c2a', lock: 'l2', won: 1, text: 'El de la piscina es daltónico. El del ambientador nació con 7 meses.' },
  { id: 'c2b', lock: 'l2', won: 2, text: 'El de la piscina estuvo federado en baloncesto. El del ambientador dobla el pulgar 90° hacia atrás.' },
  { id: 'c2c', lock: 'l2', rescue: 2, text: 'Al de la piscina le dan miedo las cámaras. El del ambientador siempre pide mojito.' },
  { id: 'c2f', lock: 'l2', rescue: 1, text: 'Hay un culpable en cada agencia.' },
  { id: 'c3a', lock: 'l3', won: 1, text: 'Quien falta esta noche ya ha salido en otro candado.' },
  { id: 'c3b', lock: 'l3', won: 2, text: 'Lo hace en su casa, a escondidas, y se los quita a su madre.' },
  { id: 'c3c', lock: 'l3', rescue: 2, text: 'P _ _ _ _   L _ _ _ _   T _ _ _ _ _ _' },
  { id: 'c3f', lock: 'l3', rescue: 1, text: 'Cuando anda por casa, se oye: toc, toc, toc.' }
];

// Concursos: cada agente responde en su móvil y cuenta la proporción de aciertos de su agencia.
// Sin options se elige entre todos los nombres. answer puede tener varias válidas.
const QUIZZES = [
  { id: 'q1', title: 'Interrogatorios',
    intro: '¿Quién asegura en su ficha que…? Preguntad, presionad y sacad la verdad. Nadie está obligado a decirla.',
    questions: [
      { id: 'a', text: '…pasó 45 minutos sin poder salir del baño de un bar?', answer: ['ana'] },
      { id: 'b', text: '…tiene un diente reconstruido?', answer: ['alejandro'] },
      { id: 'c', text: '…salió en un periódico con una vaca?', answer: ['rafa'] },
      { id: 'd', text: '…tuvo un águila enganchada en el pelo?', answer: ['inma'] },
      { id: 'e', text: '¿Y quién odia el olor del pescado, según otra ficha?', answer: ['jose'] }
    ] },
  { id: 'q2', title: '¿Qué votó el grupo?',
    intro: 'No digas lo que piensas tú: acierta a quién votó más el grupo en las fichas.',
    questions: [
      { id: 'a', text: 'Siempre la lía', answer: ['alejandro'], reveal: 'Alejandro, 8 de 9 votos' },
      { id: 'b', text: 'La persona más dramática', answer: ['andrea'], reveal: 'Andrea, 5 de 9' },
      { id: 'c', text: 'Nunca contesta los mensajes', answer: ['isa'], reveal: 'Isa, 5 de 9' },
      { id: 'd', text: 'Quien peor miente', answer: ['andrea'], reveal: 'Andrea, 4 de 9' },
      { id: 'e', text: 'Sobreviviría a un apocalipsis zombi', answer: ['moruno', 'ana'], reveal: 'Empate: Moruno y Ana, 3 cada uno' }
    ] },
  { id: 'q3', title: 'Mentiras y confesiones',
    intro: 'Último concurso de la noche.',
    questions: [
      { id: 'a', text: '¿Cuál es la mentira de Moruno?', options: ['Es daltónico', 'Ha estado federado en baloncesto', 'Es el pichichi de Boneka'], answer: ['Es el pichichi de Boneka'] },
      { id: 'b', text: '¿Cuál es la mentira de Bayantol?', options: ['Nació con 7 meses', 'Le clavó sin querer una navaja a su hermano', 'Tiene fracturada la mandíbula'], answer: ['Le clavó sin querer una navaja a su hermano'] },
      { id: 'c', text: '¿Quién describió al grupo como «Caos»?', answer: ['rafa'] },
      { id: 'd', text: '¿Quién describió al grupo como «Sacadineros»?', answer: ['alejandro'] },
      { id: 'e', text: '¿Quién describió al grupo como «El poder de la amistad»?', answer: ['jose'] }
    ] }
];

const MESSAGES = [
  { id: 'm1', step: 1, from: 'LA AGENCIA', text: 'Bienvenido/a, agente. El Expediente Andrea está cifrado con tres candados. En cada fase hay una foto, un concurso y un candado. Empezad por la foto: está en Misiones, junto a tu misión secreta.' },
  { id: 'm1b', step: 1, from: 'LA AGENCIA', text: 'El Objetivo está en la casa y sabe más de lo que cuenta. Reparte puntos a quien le convence y manda mensajes que pueden ser verdad o mentira.' },
  { id: 'm2', step: 2, from: 'LA AGENCIA', text: 'Empiezan los interrogatorios. Hay cinco preguntas en Misiones y las respuestas las tienen los demás.' },
  { id: 'u1', step: 2, from: 'FUENTE ANÓNIMA', text: 'Se rumorea que Alejandro usa pañales en vez de calzoncillos.' },
  { id: 'm3', step: 3, from: 'ÚLTIMA HORA', text: 'El Candado I está activo. Las pistas que habéis ganado os esperan en Candados.' },
  { id: 'm4', step: 4, from: 'LA AGENCIA', text: 'Segunda fase. Nueva foto de agencia: Makuppe.' },
  { id: 'u2', step: 4, from: 'FUENTE ANÓNIMA', text: 'Moruno, en su casa, es therian. Nadie ha querido dar más detalles.' },
  { id: 'm5', step: 5, from: 'LA AGENCIA', text: 'Segundo concurso: ¿qué votó el grupo? Contestad todos en Misiones.' },
  { id: 'm6', step: 6, from: 'ÚLTIMA HORA', text: 'El Candado II está activo. Uno de los presentes os está ocultando algo.' },
  { id: 'u3', step: 6, from: 'FUENTE ANÓNIMA', text: 'José mantiene una relación muy seria con el espejo de su cuarto. Muy seria. Todos los días.' },
  { id: 'm7', step: 7, from: 'LA AGENCIA', text: 'Última fase. Nueva foto de agencia: Recreación histórica.' },
  { id: 'm8', step: 8, from: 'LA AGENCIA', text: 'Último concurso: Mentiras y confesiones. Contestad todos en Misiones.' },
  { id: 'u4', step: 8, from: 'FUENTE ANÓNIMA', text: 'Alguien de esta casa mea sentado. Todavía no vamos a decir quién.' },
  { id: 'm9', step: 9, from: 'ÚLTIMA HORA', text: 'El Candado III está activo. Es el último: lo que no esté abierto cuando se abra el expediente se quedará cerrado para siempre.' },
  { id: 'm10', step: 10, from: 'EXPEDIENTE', text: 'El expediente se ha abierto. Reunid a todo el mundo.' }
];

const FINAL = {
  twist: {
    title: 'EXPEDIENTE ANDREA',
    text: 'Creíais que investigabais a Andrea.\n\nMirad bien la portada. El expediente nunca fue sobre ella.\n\nLos investigados erais vosotros.'
  },
  files: [
    { agent: 'inma', alias: 'Maku, Mumu, Patata', crime: 'Retener a un águila en el Parque de las Ciencias usando solo el pelo.', phrase: '100% yes', verdict: 'La más impuntual, por unanimidad: 9 votos de 9.' },
    { agent: 'alejandro', alias: 'Topo, Topillo', crime: 'Sospechoso principal de todos los líos desde que hay registros.', phrase: '¿Ya ves, no?', verdict: 'Siempre la lía: 8 votos de 9.' },
    { agent: 'ana', alias: 'Xixi', crime: 'Suplantación de identidad: contó que salió en MasterChef Junior y acabó haciéndose fotos con media fiesta.', phrase: 'Qué pena', verdict: 'Sobreviviría a un apocalipsis zombi, empatada con Moruno.' },
    { agent: 'rafa', alias: 'Pingüino', crime: 'Haber sido youtuber de FIFA.', phrase: 'Em (sonido)', verdict: 'Primero en dormirse: 5 votos de 9.' },
    { agent: 'fran', alias: 'Pako, Goñi', crime: 'Lanzamiento de cubata a la cara de Maku.', phrase: 'Mecorro', verdict: 'Guarda bien los secretos, según un único testigo.' },
    { agent: 'isa', alias: 'Alma Dinamita', crime: 'Cerrar todas las fiestas aunque la manden a dormir.', phrase: 'Amai', verdict: 'Nunca contesta los mensajes: 5 votos de 9.' },
    { agent: 'bayantol', alias: 'Byantolr, Antoñito', crime: 'Destrucción del ambientador del coche de Fran.', phrase: '¿Pajilla?', verdict: 'Agente doble más votado, empatado con Ana.' },
    { agent: 'jose', alias: 'Marikuki, Joaquín Sabina', crime: 'Perder 10 a 0 contra su propia rodilla en el Morche.', phrase: 'Muwenooooo, una copita', verdict: 'De los que mejor guardan un secreto, en triple empate.' },
    { agent: 'moruno', alias: 'Pinchito, Morunillo', crime: 'Vaciado de la piscina de Fran.', phrase: 'Adiós, blanca flor', verdict: 'Sobreviviría a un apocalipsis zombi, empatado con Ana.' },
    { agent: 'andrea', alias: 'Anrreuki, Gordi, Balbina', crime: 'Ataques con gas en habitáculos cerrados. Hay varias denuncias.', phrase: 'No voy a opinar (y opina)', verdict: 'La más dramática (5 de 9) y la que peor miente (4 de 9).' }
  ],
  quotes: [
    { text: 'Alejandro usa pañales en vez de calzoncillos.', author: 'bayantol' },
    { text: 'Un ministro me quería llevar a casarme en Kuwait.', author: 'inma' },
    { text: 'Paiba y sus mocasines.', author: 'rafa' },
    { text: 'Hace unos años casi me precipito por una montaña de Asturias. Vi mi vida pasar.', author: 'alejandro' },
    { text: 'Moruno en su casa es therian.', author: 'ana' },
    { text: 'Beberme el agua de las plantas. Ecofriendly.', author: 'jose' },
    { text: 'Andrea en tres palabras: guapa, lista y auditorista.', author: 'isa' },
    { text: 'Lo de José y el espejo.', author: 'fran' },
    { text: 'Meo sentado.', author: 'moruno' }
  ]
};

export default { GAME, AGENCIES, AGENTS, MISSIONS, LOCKS, CLUES, QUIZZES, MESSAGES, FINAL };
