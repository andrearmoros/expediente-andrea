/**
 * OPERACIÓN EXPEDIENTE ANDREA — Formulario de reclutamiento
 *
 * CÓMO USARLO
 * 1. Entra en https://script.google.com y pulsa "Nuevo proyecto".
 * 2. Borra lo que haya y pega TODO este archivo.
 * 3. (Opcional) Rellena la lista INVITADOS de abajo con los nombres.
 *    Si la rellenas, las preguntas de "¿Quién es el más...?" serán una cuadrícula
 *    para elegir nombres; si la dejas vacía, serán de texto libre.
 * 4. Arriba, elige la función "crearFormulario" y pulsa "Ejecutar". Acepta los permisos.
 * 5. Abre "Registro de ejecución": ahí salen el enlace para EDITAR y el enlace para ENVIAR.
 * 6. IMPORTANTE: en el editor del formulario, en la sección "Información sobre el objetivo",
 *    añade a mano una pregunta de tipo "Subir archivo" para las fotos (Google no deja crearla
 *    desde un script). Las fotos se guardan en tu Drive y nadie más puede verlas.
 *
 * Después puedes retocar cualquier pregunta desde Google Forms como siempre.
 */

const INVITADOS = []; // Ejemplo: ['Andrea', 'Lucía', 'Marcos', 'Paula']

function crearFormulario() {
  const form = FormApp.create('Ficha de reclutamiento · CLASIFICADO');
  form.setDescription(
    'Agente:\n\n' +
    'Has sido seleccionado/a para una operación que tendrá lugar el 3 de enero. ' +
    'Para preparar tus misiones necesitamos conocerte a ti, al grupo y al objetivo.\n\n' +
    'Responde con sinceridad y con todo el detalle que puedas: cuanto más nos cuentes, mejor será el juego. ' +
    'Las preguntas marcadas como opcionales puedes saltártelas.\n\n' +
    'Este documento es CONFIDENCIAL. No comentes tus respuestas con nadie.\n' +
    'Tiempo estimado: 15–20 minutos.'
  );
  form.setProgressBar(true);
  form.setCollectEmail(false);
  form.setConfirmationMessage(
    'Ficha recibida. Tu reclutamiento está en proceso.\n' +
    'Recibirás instrucciones el 3 de enero. Hasta entonces: silencio absoluto.'
  );

  // ───────────── 1. IDENTIFICACIÓN ─────────────
  corto(form, 'Nombre real', '', true);
  corto(form, '¿Qué nombre en clave te gustaría tener?', 'Opcional. Si lo dejas en blanco, te asignaremos uno (y quizá no te guste).', false);
  opciones(form, '¿Cuánto tiempo hace que conoces a Andrea?',
    ['Menos de 1 año', '1–3 años', '3–5 años', '5–10 años', 'Más de 10 años'], true);
  largo(form, '¿Cómo os conocisteis?', 'Cuéntalo con detalle, aunque sea una historia aburrida.', true);

  // ───────────── 2. PERFIL DEL AGENTE ─────────────
  seccion(form, 'Perfil del agente',
    'Esta información sirve para diseñar TUS misiones personales.');
  corto(form, 'Tu muletilla o frase que siempre dices', '', true);
  largo(form, '¿Qué es lo que siempre acabas haciendo en las fiestas?', '', true);
  corto(form, 'Tu mayor manía', '', false);
  corto(form, 'Tu talento oculto (vale que sea inútil)', '', false);
  corto(form, 'Una canción que no puede faltar en la fiesta', '', false);
  corto(form, 'Tu bebida o comida de fiesta', '', false);
  largo(form, 'Dos verdades y una mentira sobre ti',
    'Escribe tres afirmaciones sobre ti e indica al final cuál es la mentira. Se usarán en el juego.', true);
  escala(form, '¿Cuánto te atreves con los retos?', 1, 5, 'Nada, déjame tranquilo/a', 'Lo que sea', true);
  casillas(form, '¿Qué tipo de retos te gustan más?',
    ['Hacer fotos', 'Hablar con gente / conseguir información', 'Actuar o hacer teatro',
     'Pruebas de ingenio y acertijos', 'Retos con bebida', 'Retos físicos o de habilidad'], false);
  largo(form, '¿Hay algo que NO quieras que te toque hacer?',
    'Opcional y confidencial. Lo respetaremos sí o sí.', false);

  // ───────────── 3. ARCHIVO DEL GRUPO ─────────────
  seccion(form, 'Archivo del grupo',
    'La historia, las bromas internas y el lore que solo vosotros entendéis.');
  corto(form, 'Describe al grupo en una frase', '', true);
  largo(form, 'El momento más mítico que habéis vivido juntos', 'Con todos los detalles que recuerdes.', true);
  largo(form, 'El sitio, plan o viaje más legendario del grupo', '', false);
  largo(form, 'Una broma interna o frase que solo entendéis vosotros', 'Escríbela y explica de dónde viene.', true);
  largo(form, 'Un "incidente" que nadie del grupo ha olvidado', '', false);
  largo(form, 'Apodos que tengáis en el grupo', '¿De quién son y por qué?', false);
  largo(form, 'Una tradición o algo que el grupo siempre acaba haciendo', '', false);

  const categorias = [
    'El/la más impuntual',
    'El/la más dramático/a',
    'El/la primero/a en dormirse',
    'El/la que la lía siempre',
    'El/la que nunca contesta los mensajes',
    'El/la que mejor guarda un secreto',
    'El/la que peor miente',
    'El/la que sobreviviría a un apocalipsis zombi'
  ];
  if (INVITADOS.length > 0) {
    form.addGridItem()
      .setTitle('¿Quién del grupo es...?')
      .setHelpText('Elige una persona por fila.')
      .setRows(categorias)
      .setColumns(INVITADOS);
  } else {
    seccion(form, '¿Quién del grupo es...?', 'Escribe un nombre en cada una.');
    categorias.forEach(function (c) { corto(form, c, '', false); });
  }

  // ───────────── 4. ZONA CONFIDENCIAL ─────────────
  seccion(form, 'Zona confidencial',
    'Preguntas comprometidas. Todas son opcionales. Si se usan en el juego, será de forma anónima.');
  largo(form, 'Un pequeño secreto tuyo que el grupo no sepa', '', false);
  largo(form, 'Algo que hiciste y que nadie sabe que fuiste tú', '', false);
  corto(form, 'Si alguien del grupo fuera un agente doble, ¿quién sería? ¿Por qué?', '', false);
  corto(form, '¿A quién del grupo le leerías el móvil durante 5 minutos?', '', false);
  corto(form, '¿Con quién del grupo NO compartirías habitación en un viaje? ¿Por qué?', '', false);
  largo(form, 'La peor decisión que has visto tomar a alguien del grupo', 'Puedes omitir nombres.', false);
  largo(form, 'Un rumor (real o inventado) que te gustaría que circulara en la fiesta', '', false);

  // ───────────── 5. INFORMACIÓN SOBRE EL OBJETIVO ─────────────
  seccion(form, 'Información sobre el objetivo',
    'El objetivo de la operación es Andrea. Con estas respuestas generaremos las pistas del juego. ' +
    'Sé todo lo detallado/a que puedas.');
  corto(form, 'Describe a Andrea en tres palabras', '', true);
  largo(form, 'Tu primer recuerdo con Andrea', '', true);
  largo(form, 'El "delito" más grave que ha cometido Andrea', 'Una anécdota que la retrate.', true);
  corto(form, 'La manía más típica de Andrea', '', false);
  corto(form, 'La frase más típica de Andrea', '', false);
  corto(form, 'Si Andrea fuera un personaje de película o serie, ¿cuál sería?', '', false);
  largo(form, '¿Cómo será Andrea dentro de 10 años?', '', false);
  largo(form, 'Algo que admiras del objetivo y nunca le has dicho', '', false);
  largo(form, 'Si pudieras dejarle un mensaje cifrado al objetivo, ¿qué le dirías?',
    'Escríbelo como si ella fuera a leerlo.', false);
  // ← Aquí hay que añadir a mano la pregunta "Subir archivo" para las fotos (ver paso 6 de arriba).
  corto(form, 'Enlace a fotos del objetivo',
    'Opcional. Las más comprometidas, mejor. Pega un enlace de Google Drive o Google Fotos.', false);

  // ───────────── 6. CIERRE ─────────────
  seccion(form, 'Cierre de la ficha', '');
  largo(form, '¿Algo más que debamos saber para la operación?', '', false);
  form.addCheckboxItem()
    .setTitle('Juramento')
    .setChoiceValues(['Juro no contarle a nadie lo que he respondido en esta ficha'])
    .setRequired(true);

  Logger.log('Enlace para EDITAR: ' + form.getEditUrl());
  Logger.log('Enlace para ENVIAR a los invitados: ' + form.getPublishedUrl());
  Logger.log('Recuerda: añade a mano la pregunta "Subir archivo" en "Información sobre el objetivo".');
}

// ───────────── Funciones auxiliares ─────────────
function seccion(form, titulo, ayuda) {
  form.addPageBreakItem().setTitle(titulo).setHelpText(ayuda);
}
function corto(form, titulo, ayuda, obligatoria) {
  form.addTextItem().setTitle(titulo).setHelpText(ayuda).setRequired(obligatoria);
}
function largo(form, titulo, ayuda, obligatoria) {
  form.addParagraphTextItem().setTitle(titulo).setHelpText(ayuda).setRequired(obligatoria);
}
function opciones(form, titulo, valores, obligatoria) {
  form.addMultipleChoiceItem().setTitle(titulo).setChoiceValues(valores).setRequired(obligatoria);
}
function casillas(form, titulo, valores, obligatoria) {
  form.addCheckboxItem().setTitle(titulo).setChoiceValues(valores).setRequired(obligatoria);
}
function escala(form, titulo, min, max, etqMin, etqMax, obligatoria) {
  form.addScaleItem().setTitle(titulo).setBounds(min, max).setLabels(etqMin, etqMax).setRequired(obligatoria);
}


// Ajuste posterior: desplegable de nombres y cuadrícula "¿Quién del grupo es...?"
function actualizarNombres() { const form = FormApp.openById('11i9hAcX1ls50XOmca62K-kzlf5SjXfKUytcwm_dxSxw'); const asistentes = ['Alejandro', 'Ana', 'Bayantol', 'Fran', 'José', 'Isa', 'Moruno', 'Inma', 'Rafa']; const todos = ['Andrea'].concat(asistentes); const items = form.getItems(); let iNombre = -1; let iSec = -1; items.forEach(function (it, i) { if (it.getTitle() === 'Nombre real') { iNombre = i; } if (it.getType() === FormApp.ItemType.PAGE_BREAK && it.getTitle() === '¿Quién del grupo es...?') { iSec = i; } }); if (iNombre < 0 || iSec < 0) { throw new Error('No encuentro las preguntas: ' + iNombre + ' ' + iSec); } const cats = []; for (let k = iSec + 1; k <= iSec + 8; k++) { cats.push(items[k].getTitle()); } for (let k = iSec + 8; k >= iSec + 1; k--) { form.deleteItem(k); } items[iSec].asPageBreakItem().setHelpText('Marca una persona en cada fila.'); const grid = form.addGridItem().setTitle('¿Quién del grupo es...?').setRows(cats).setColumns(todos); form.moveItem(grid.getIndex(), iSec + 1); const lista = form.addListItem().setTitle('¿Quién eres?').setHelpText('Elige tu nombre.').setChoiceValues(asistentes).setRequired(true); form.moveItem(lista.getIndex(), iNombre); form.deleteItem(iNombre + 1); Logger.log('Listo. Categorías: ' + cats.join(' | ')); }
