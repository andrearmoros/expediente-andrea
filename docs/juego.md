# En qué consiste el juego

Esta guía explica el juego completo **sin spoilers**. Las soluciones, las misiones secretas, los textos de los concursos y el final están en `contenido.mjs`: no lo abras si vas a jugar.

Describe lo que la web hace hoy, comprobado en el código. Las palabras en negrita se definen en [`GLOSSARY.md`](../GLOSSARY.md).

## La idea

*Operación Expediente Andrea* es un juego de espías para una fiesta de cumpleaños. Dura dos horas y media y se juega en persona: el móvil reparte retos y lleva la cuenta, pero casi todo ocurre hablando, actuando, negociando y engañando a los demás.

Dos **agencias**, ÓRBITA y NOCTURNO, compiten por descifrar un expediente cerrado con tres **candados**. **Gana la agencia con más puntos**, no la que abre más candados. Abrirlos es la forma de conseguir más puntos de una vez, y el expediente se abre igualmente cuando acaba el tiempo.

El contenido es personal: sale de un formulario que los invitados rellenaron antes de la fiesta, con anécdotas, apodos y votaciones sobre el grupo. Por eso la mejor fuente de respuestas son los propios invitados.

## Quién participa

**Los agentes** son los invitados. Todos abren **el mismo enlace**, tocan su nombre en la lista y lo confirman; entonces descubren su nombre en clave y su agencia, que ya están asignados. El móvil recuerda quién es cada uno.

**Andrea es El Objetivo.** No compite y no aparece en la lista: entra con un enlace privado, que no debe compartir. Ve las soluciones de los candados y dirige la noche desde **Control**:

- Comparte el enlace de los jugadores y ve quién ha entrado y quién falta.
- Decide cuándo empieza el juego.
- Da o quita puntos, con un motivo que ven todos.
- Envía **información** a una agencia, gratis o cobrando puntos. Puede ser una pista real o un texto suyo, verdadero o falso.
- Lanza **relámpagos** cuando quiere.
- Resuelve las verificaciones pendientes.
- Pasa las pantallas del final.

**El reparto depende de Isa.** Si juega, son 5 en ÓRBITA y 4 en NOCTURNO, que recibe una misión secreta más para compensar. Si no viene, José pasa de ÓRBITA a NOCTURNO y son 4 contra 4. Isa ha confirmado que viene, y es lo que la web da por hecho. Si cambiara, Andrea debe marcarlo en Control antes de compartir el enlace, y el nombre de Isa desaparecerá de la lista.

**Si alguien elige un nombre ya usado en otro móvil**, la web le avisa pero le deja pasar, por si ha cambiado de teléfono. Andrea ve en Control que ese nombre ha entrado en dos móviles. No hay un botón para cambiar de nombre después de confirmarlo.

## Cómo se ganan y se gastan puntos

Las dos agencias empiezan con 0 puntos, así que no pueden comprar nada hasta ganar los primeros.

| Acción | Puntos |
|---|---|
| Misión secreta verificada | +20 |
| Misión de agencia | +30 la primera, +40 la segunda |
| Relámpago | +40 los programados, +30 los que lanza Andrea |
| Concurso | De 0 a +40, según la proporción de aciertos |
| Abrir un candado | +100 la primera agencia, +50 la segunda |
| Fallar un intento en un candado | −10 |
| Comprar una pista | −20, −40 o −80 |
| Sabotear a la otra agencia | −40 |
| Decisión de Andrea | De −20 a +30 cada vez |
| Comprar información a Andrea | De 0 a −50, según el precio que ponga |

No se puede comprar sin puntos suficientes, pero los fallos y las decisiones de Andrea sí pueden dejar a una agencia en negativo.

## Las piezas del juego

### Misiones secretas

Cada agente ve la suya y suele consistir en conseguir que un rival haga o diga algo. Al lograrlo, elige en el móvil al rival implicado, y ese rival lo confirma o lo desmiente en el suyo. Andrea también puede resolverlo.

- Si se confirma, la agencia gana los puntos.
- Si se desmiente, no pierde nada y el agente puede volver a intentarlo.

### Misiones de agencia

Hay dos y se demuestran con una foto. Las dos agencias pueden completar cada una, una sola vez, y no compiten por llegar antes. Siguen abiertas hasta el final.

### Relámpagos

Duran 10 minutos, se demuestran con una foto y solo puntúa la primera agencia que la envía. Hay dos programados y cinco que Andrea puede lanzar cuando quiera, una vez cada uno. Uno de esos cinco espera a que las dos agencias hayan abierto o sellado el Candado III.

### Concursos

Hay tres, de cinco preguntas. Cada agente contesta en su móvil y puede cambiar su respuesta hasta el cierre. Cuenta la proporción de aciertos de toda la agencia, por lo que una respuesta en blanco equivale a un fallo y ser uno más no da ventaja. Al cerrar, todos ven las respuestas correctas.

Ejemplo: si una agencia de 4 acierta 10 de sus 20 respuestas, suma 20 puntos.

### Candados

Son tres enigmas que se activan a lo largo de la noche. Cada agencia los resuelve por separado, tiene **tres intentos por candado compartidos entre todos sus agentes** y pierde 10 puntos por fallo. Al tercer fallo queda **sellado** para ella.

No importan las mayúsculas ni las tildes, y se aceptan varias formas de escribir la respuesta. Hay un máximo de palabras para que nadie pruebe una lista. Al abrirlo, la agencia recibe un **fragmento** de la historia.

### Pistas, información y sabotaje

Cada candado tiene tres pistas de pago, más reveladoras cuanto más caras, y una gratuita que llega a las dos agencias a una hora fijada.

Una agencia puede sabotear a la otra una vez por candado, mientras la rival no lo haya abierto. La rival recibe una pista falsa con el mismo aspecto que una pista enviada por Andrea. En la actividad pública solo aparece que alguien «ha comprado información» por 40 puntos, lo mismo que cuesta una pista normal. De ahí sale la duda de la noche: **nada de lo que llega como información es seguro**.

## Cómo transcurre la noche

Cada uno puede entrar cuando quiera. Antes de empezar, los móviles solo muestran que están a la espera. Nada sucede hasta que Andrea pulsa «Empezar ahora» o fija una hora.

Estas horas son el **horario base**. Si Andrea empieza a las 00:00 en lugar de a las 23:00, todo se retrasa una hora.

| Hora | Qué ocurre |
|---|---|
| 23:00 | Comienzo: misiones secretas y Candado I |
| 23:20–00:08 | Primer concurso |
| 23:35 | Primera misión de agencia |
| 23:45 | Candado II |
| 23:55–00:05 | Primer relámpago programado |
| 00:00 | Pista gratis del Candado I |
| 00:10–00:30 | Tregua |
| 00:12–00:30 | Segundo concurso |
| 00:30 | Candado III y pista gratis del Candado II |
| 00:35 | Segunda misión de agencia |
| 00:43–00:53 | Segundo relámpago programado |
| 00:55–01:15 | Tercer concurso |
| 01:10 | Pista gratis del Candado III |
| 01:30 | Fin y apertura del expediente |

Entre medias, al **Buzón** llegan mensajes de la historia y rumores. En la **Central** todos ven la actividad de ambas agencias y las fotos.

Durante la **tregua** no se pueden enviar misiones secretas ni de agencia. Los candados, las pistas y el concurso siguen funcionando.

## El final

Al acabar el tiempo se oculta el marcador, dejan de contar las acciones nuevas y todos los móviles pasan a la vez a la apertura del **expediente**. Andrea avanza las pantallas; si tarda más de 3 minutos en una, puede hacerlo cualquiera.

Hay una parte en la que los agentes participan, pero no da puntos. La última pantalla anuncia la agencia ganadora o un empate.

Las misiones secretas que quedaron pendientes todavía pueden verificarse y cambiar el resultado. Andrea debería resolverlas antes de llegar a la última pantalla.

## Decisiones confirmadas por Andrea

El 1 de enero de 2027, Andrea confirmó que la web debe seguir comportándose así:

1. **Las fotos puntúan al instante y nadie las aprueba.** Si una no cumple, Andrea quita los puntos desde Control: −20 dos veces si eran 40, o −20 y −10 si eran 30. La misión no se reabre y la foto sigue en la Central. Si la otra agencia sí cumplió un relámpago, Andrea le da los puntos a mano.
2. **Un rival puede mentir al verificar, y las discusiones las decide Andrea.** El «no» de un rival no se puede cambiar. Si el agente tenía razón, Andrea le da +20 a su agencia con un motivo que no revele la misión, porque lo leen todos. Después, el agente no debe reenviarla: la web no lo impide y cobraría dos veces.
3. **Andrea puede lanzar relámpagos durante la tregua.** Es una sorpresa que solo ella puede provocar; no hay ninguno programado en esa pausa.
4. **Una pista vendida por Andrea sigue a la venta.** Si desapareciera de la lista, la agencia sabría que era verdadera. Si alguien la paga dos veces, Andrea puede devolverle puntos.
5. **Abrir los tres candados no tiene premio propio.** Solo cuentan los puntos, así que una agencia puede ganar sin abrir ninguno.

Las correcciones de puntos deben hacerse **antes de que acabe el tiempo**: después, la web ya no las cuenta.

## Lo que no forma parte del juego actual

La carpeta `archivo/` conserva una versión antigua, con una pantalla para la tele y otro horario. No se usa.
