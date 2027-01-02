# En qué consiste el juego

Esta guía explica el juego completo **sin spoilers**. Las soluciones, las misiones secretas, los textos de los concursos y el final están en `contenido.mjs`: no lo abras si vas a jugar.

Describe lo que la web hace hoy, comprobado en el código. Las palabras en negrita se definen en [`GLOSSARY.md`](../GLOSSARY.md).

## La idea

*Operación Expediente Andrea* es un juego de espías para una fiesta de cumpleaños. Dura alrededor de una hora y se juega en persona: el móvil reparte retos y lleva la cuenta, pero casi todo ocurre hablando, actuando, negociando y engañando a los demás.

Dos **agencias**, ÓRBITA y NOCTURNO, compiten por descifrar un expediente cerrado con tres **candados**. La partida tiene tres **fases** iguales: foto, concurso y candado. Los retos dan puntos y **pistas**, y las pistas ayudan a abrir el candado de esa fase. **Gana la agencia con más puntos**, no la que abre más candados. El expediente se abre al final aunque quede alguno cerrado.

El contenido es personal: sale de un formulario que los invitados rellenaron antes de la fiesta, con anécdotas, apodos y votaciones sobre el grupo. Por eso la mejor fuente de respuestas son los propios invitados.

## Quién participa

**Los agentes** son los invitados. Todos abren **el mismo enlace**, tocan su nombre en la lista y lo confirman; entonces descubren su nombre en clave y su agencia, que ya están asignados. El móvil recuerda quién es cada uno.

**Andrea es El Objetivo.** No compite y no aparece en la lista: entra con un enlace privado, que no debe compartir. Ve las soluciones de los candados y dirige la noche desde **Control**:

- Comparte el enlace de los jugadores y ve quién ha entrado y quién falta.
- Pulsa «Siguiente» para empezar y para pasar todos los móviles al siguiente paso.
- Decide las misiones secretas que un rival niega o no contesta.
- Da pistas de rescate a las dos agencias a la vez.
- Lanza **misiones sorpresa** mientras hay un candado en juego.
- Envía mensajes, verdaderos o falsos, a una sola agencia.
- Da o quita puntos, con un motivo que ven todos.
- Pasa las pantallas del final.

**El reparto depende de Isa.** Si juega, son 5 en ÓRBITA y 4 en NOCTURNO, que recibe una misión secreta más para compensar. Si no viene, José pasa de ÓRBITA a NOCTURNO y son 4 contra 4. Isa ha confirmado que viene, y es lo que la web da por hecho. Si cambiara, Andrea debe marcarlo en Control antes de compartir el enlace, y el nombre de Isa desaparecerá de la lista.

**Si alguien elige un nombre ya usado en otro móvil**, la web le avisa pero le deja pasar, por si ha cambiado de teléfono. Andrea ve en Control que ese nombre ha entrado en dos móviles. No hay un botón para cambiar de nombre después de confirmarlo.

## Cómo transcurre la noche

Cada uno puede entrar cuando quiera. Antes de empezar, los móviles solo muestran que están a la espera.

| Fase | Foto (unos 5 min) | Concurso (unos 5 min) | Candado (unos 10 min) |
|---|---|---|---|
| 1 | Primera foto de agencia | Primer concurso | Candado I |
| 2 | Segunda foto de agencia | Segundo concurso | Candado II |
| 3 | Tercera foto de agencia | Tercer concurso | Candado III |

No hay horario. **Andrea pulsa «Siguiente» y todos los móviles cambian de paso a la vez**, después de confirmarlo. El tiempo que aparece es orientativo y nunca cierra nada. En la partida real no se puede volver a un paso anterior ni saltarse ninguno. La partida se puede empezar cualquier día y a cualquier hora. Para que nadie empiece la partida real por error, la primera confirmación avisa de que es la partida real, de que no se puede deshacer y de quién no ha entrado todavía. En un ensayo, avisa de que es un ensayo.

Control enseña quién falta en cada paso: qué agencia no ha mandado la foto, qué agentes no han contestado todo el concurso o qué agencia no ha abierto el candado.

## Puntos y pistas

Las dos agencias empiezan con 0 puntos.

| Acción | Puntos | Pista |
|---|---|---|
| Foto de agencia | +40 la primera agencia, +20 la segunda | Una para cada agencia que la mande |
| Concurso | De 0 a +40, según la proporción de aciertos | Una para la agencia con mayor proporción; las dos si empatan |
| Abrir un candado | +100 la primera agencia, +50 la segunda | No |
| Fallar una respuesta en un candado | −10 | No |
| Misión secreta | +20 | No |
| Misión sorpresa | +40 la primera agencia, +20 la segunda | No |
| Decisión de Andrea | De −40 a +40 cada vez | No |

Los fallos y las decisiones de Andrea pueden dejar a una agencia en negativo.

## Las piezas del juego

### Fotos de agencia

Hay una por fase y cada agencia puede mandarla una vez. Puntúan al instante, sin que nadie las apruebe. Cuando Andrea pasa al concurso, se cierran: una foto tardía no cuenta.

### Concursos

Hay tres, de cinco preguntas. Cada agente contesta en su móvil y puede cambiar su respuesta hasta que Andrea lo cierra. Cuenta la proporción de aciertos de toda la agencia, por lo que una respuesta en blanco equivale a un fallo y ser uno más no da ventaja. Al cerrar, todos ven las respuestas correctas.

Ejemplo: si una agencia de 4 acierta 10 de sus 20 respuestas, suma 20 puntos. Si ninguna agencia acierta nada, ninguna recibe pista.

### Candados

Son tres enigmas, uno por fase. El enigma aparece al empezar su paso, junto a las pistas que la agencia ya ha ganado. Cada agencia lo resuelve por separado y **puede probar las veces que quiera**, pero cada fallo cuesta 10 puntos.

Un candado sin abrir sigue disponible en las fases siguientes, por los mismos puntos, hasta que se abre el expediente.

No importan las mayúsculas ni las tildes, y se aceptan varias formas de escribir la respuesta. Hay un máximo de palabras para que nadie pruebe una lista. Al abrirlo, la agencia recibe un **fragmento** de la historia.

### Pistas

Las que se ganan en una fase son siempre del candado de esa fase y llegan de menos a más reveladora. Además, cada candado tiene dos **pistas de rescate** que Andrea puede dar, de una en una, a las dos agencias a la vez. La segunda es la más reveladora de todas.

### Misiones secretas

Cada agente ve la suya, que dura toda la partida y suele consistir en conseguir que un rival haga o diga algo. Al lograrlo, elige en el móvil al rival implicado, y ese rival lo confirma o lo niega en el suyo.

- Si lo confirma, la agencia gana los puntos.
- Si lo niega o no contesta, decide Andrea.
- Si Andrea dice que no, el agente puede volver a intentarlo.

Una misión nunca puntúa dos veces.

### Misiones sorpresa

Hay seis, se demuestran con una foto y Andrea puede lanzar cada una una sola vez, solo mientras el paso actual es un candado. Se cierran al pasar al siguiente paso. Una de ellas espera a que las dos agencias hayan abierto el Candado III.

### Mensajes de Andrea

Llegan a una sola agencia y pueden ser verdad o mentira. Las pistas de rescate, en cambio, siempre son verdaderas.

## Las pantallas de los agentes

- **Misiones:** el reto actual, la misión secreta y las confirmaciones pendientes.
- **Candados:** los enigmas y las pistas de la agencia.
- **Actividad:** mensajes de la historia, rumores, avisos, puntos y fotos. Cada aviso indica si lo ven todos, solo la agencia o solo ese agente.

## El final

Después del tercer candado, Andrea pulsa «Siguiente» una última vez. Se oculta el marcador, dejan de contar las acciones nuevas y todos los móviles pasan a la vez a la apertura del **expediente**. Andrea avanza las pantallas; si tarda más de 3 minutos en una, puede hacerlo cualquiera.

Hay una parte en la que los agentes participan, pero no da puntos. La última pantalla anuncia la agencia ganadora o un empate.

Las misiones secretas que quedaron pendientes todavía puede decidirlas Andrea y cambiar el resultado. Debería resolverlas antes de llegar a la última pantalla.

## Ensayar

Un **ensayo** es una partida que no cuenta, con el mismo contenido y las mismas reglas. Hay un único enlace de ensayo, que no cambia nunca: todos los móviles que lo abren entran en el mismo. Andrea también aparece en la lista de nombres. Por eso **el enlace enseña las soluciones** y no debe llegar al grupo.

Basta un móvil para ensayar la partida entera. Qué probar con uno, dos o tres móviles, y qué debería pasar, está en la [guía de ensayo](ensayo.md). Todas las pantallas llevan una franja que dice «ENSAYO» y permite:

- **Cambiar de persona.** Se elige a Andrea o a cualquier agente que juegue, tantas veces como haga falta y sin confirmaciones. No cambia los puntos, las respuestas ni quién viene a la fiesta. El móvil recuerda a la última persona elegida aunque se recargue la página o se empiece de nuevo.
- **«Que actúen los invitados».** Los **invitados simulados** hacen lo que falta en el paso actual: mandan la foto, contestan el concurso con aciertos y fallos, o abren el candado. También confirman las misiones secretas que esperan su respuesta. Si no les queda nada por hacer, la web lo dice.
- **«Ir a…».** Lleva todos los móviles a cualquier paso o directamente al expediente, después de confirmarlo. Hacia delante, los invitados simulados completan cada paso que falta antes de pasar al siguiente, así que se llega con puntos y pistas; el paso elegido queda sin tocar. Para volver atrás o repetir el paso actual, el ensayo empieza de nuevo y avanza desde la espera. Mientras dura, la franja muestra el progreso y no deja usar las demás herramientas. Si algo falla, lo dice y el ensayo se queda en el paso al que haya llegado.
- **«Empezar de nuevo».** Después de confirmarlo, todos los móviles conectados vuelven a la espera sin recargar, con todo a cero y cada uno con la misma persona.

Los invitados simulados solo actúan cuando se les pide, con su botón o al ir a un paso, y nunca por un agente que alguien tenga en un móvil, así que se puede probar qué pasa cuando una persona no contesta. Si todos los agentes de una agencia están en algún móvil, nadie actúa por ella. Un móvil sigue contando con su última persona aunque se cierre, hasta que cambia de persona o se empieza de nuevo.

No empiezan misiones secretas, no niegan ninguna, no fallan candados, no mandan fotos de misiones sorpresa ni participan en el final. Todo eso se prueba cambiando de persona.

Nada de lo que se hace en un ensayo afecta a la partida real, que no muestra la franja ni permite usar sus herramientas. En un ensayo, Control comparte el enlace de ensayo; el de los jugadores solo se comparte desde la partida real. Si alguien abre un enlace de ensayo antiguo, la web le dice que ya no es válido.

## Decisiones confirmadas por Andrea

El 2 de enero de 2027, Andrea aprobó este formato de tres fases. Con él:

1. **Las fotos puntúan al instante y nadie las aprueba.** Si una no cumple, Andrea quita los puntos desde Control. La pista ya entregada se conserva, el reto no se reabre y la foto sigue en Actividad.
2. **Un rival puede mentir al verificar, y las discusiones las decide Andrea** desde Control.
3. **Abrir los tres candados no tiene premio propio.** Solo cuentan los puntos, así que una agencia puede ganar sin abrir ninguno.

Las correcciones de puntos deben hacerse **antes de abrir el expediente**: después, la web ya no las cuenta.

## Lo que no forma parte del juego actual

La carpeta `archivo/` conserva una versión antigua, con una pantalla para la tele y otro horario. No se usa.
