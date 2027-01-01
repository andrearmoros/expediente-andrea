# Operación Expediente Andrea — contexto para seguir trabajando

Juego web para el cumpleaños de Andrea, **3 de enero de 2027**, de alrededor de una hora, en tres fases que dirige Andrea. Cada invitado juega en su móvil. Dos agencias, ÓRBITA y NOCTURNO, compiten por abrir tres candados.

- `archivo/` (la tele y el contenido de ejemplo) es una versión antigua.
- `decisiones_v3.md`, `pruebas_borrador.md` y `mensajes_para_andrea.md` son notas personales con datos de los invitados. No están en el repositorio, solo en el ordenador original, y no hacen falta para la web.

## Empezar en otro ordenador
Hacen falta Git y Node.js 24 o posterior. No hay dependencias que instalar.
1. `git clone https://github.com/andrearmoros/expediente-andrea.git`
2. `node cifrar.mjs` (genera `app/contenido.enc` y `enlaces.txt`, que no se suben)
3. `node probar.mjs`

## Archivos
El repositorio tiene todo el código fuente y es público, por decisión de Andrea. La web publicada es solo la carpeta `app/`.

| Archivo | Qué es |
|---|---|
| `contenido.mjs` | Todo el contenido: misiones, candados, pistas, concursos, rumores y final. Se edita aquí. |
| `cifrar.mjs` | Cifra el contenido en `app/contenido.enc` y escribe `enlaces.txt` con los dos enlaces de la fiesta y el de ensayo. Ejecutar tras cada cambio para probar en local: `node cifrar.mjs` |
| `secreto.json` | Clave e id de la partida real. **No borrar:** sin él, los enlaces repartidos dejan de valer. |
| `probar.mjs` | Pruebas automáticas de las reglas: `node probar.mjs` |
| `.github/workflows/desplegar.yml` | Cifra, prueba y publica la web con cada push a `main`. |
| `firestore.rules` | Reglas de Firebase. Se publican a mano en la consola. |
| `app/js/data.js` | Descifra el contenido con la clave del enlace (`#k=`). |
| `app/js/partida.js` | Qué partida abre el enlace, qué ensayo está en curso y cómo se escriben los enlaces. |
| `app/js/ensayo.js` | Franja «ENSAYO» con sus herramientas. |
| `app/js/game.js` | Pasos y reglas: `derive(events)` calcula todo el estado. |
| `app/js/store.js` | Eventos en Firestore. En un ensayo, sigue los reinicios. |
| `app/js/player.js` | Pantallas de los agentes, control de Andrea y final. |

## Cómo ensayar
Hay un solo enlace de ensayo (`?partida=ensayo`), que no cambia nunca y está en `enlaces.txt`. Todos los móviles que lo abren entran en el mismo ensayo. En la lista de nombres también aparece Andrea, así que el enlace **enseña las soluciones**: no lo mandes al grupo.

En el ordenador:
1. `node cifrar.mjs http://localhost:5173/` (escribe en `enlaces.txt` los enlaces de este ordenador; sin dirección, escribe los de la web publicada)
2. `node app/dev-server.mjs`
3. Abrir el enlace de ensayo. Necesita internet, porque usa Firebase. `localhost` y `127.0.0.1` valen como dos dispositivos distintos.

La franja «ENSAYO» está en todas las pantallas. «Empezar de nuevo» devuelve todos los móviles conectados a la espera, y cada uno conserva su persona.

La partida real no tiene franja ni herramientas de ensayo. Solo avanza con «Siguiente», y no antes del mediodía de la fiesta.

### Cómo se guarda un ensayo
- Los eventos no se pueden borrar, así que cada reinicio crea un historial nuevo: `partidas/ensayo-<id>/eventos`. Antes del primer reinicio se usa `ensayo-inicial`.
- `partidas/ensayo/eventos` solo guarda los reinicios: eventos `step` con ref `reinicio` y el id en `value`. Vale el último según la hora del servidor.
- La persona se recuerda en el móvil para todos los ensayos, y los avisos ya vistos, para cada uno.
- Cualquier otro valor de `?partida`, incluidos los enlaces de ensayo antiguos, muestra que el enlace ya no es válido.

## Firebase
- Proyecto `expediente-andrea` (plan gratuito), Firestore en Madrid y acceso anónimo.
- Reglas nuevas publicadas y probadas el 28-12-2026.

## Web
- Dirección: https://andrearmoros.github.io/expediente-andrea/ (repositorio público `andrearmoros/expediente-andrea`).
- Para cambiar textos: editar `contenido.mjs`, commit y push a `main`. GitHub Actions cifra, pasa las pruebas y publica; si fallan, no publica. Los enlaces no cambian.

## Siguientes pasos
1. Ensayo con 2 o 3 móviles con el enlace de ensayo de `enlaces.txt`, con una foto hecha con la cámara y llegando hasta el final.
   El enlace de ensayo abre la web publicada, así que para ensayar una rama sin publicar hay que servir su carpeta `app/` en otra dirección HTTPS y generar los enlaces con `node cifrar.mjs https://esa-direccion/`. Con `http://` y la IP del ordenador no funciona: los móviles solo descifran el contenido con HTTPS.
2. Andrea abre su enlace y pulsa «Compartir enlace de jugadores» en Control para mandarlo al grupo.
3. Comprobar en Control que han entrado todos antes de empezar. Isa viene: no hay que cambiar nada.

## Enlaces
- La fiesta tiene dos: el de los jugadores, igual para todos, y el de Andrea, que lleva su código (`?c=`) y enseña las soluciones. El de ensayo es otro.
- Cada invitado elige su nombre y su móvil lo recuerda, por separado en la partida real y en los ensayos.
- Control comparte el enlace de la partida abierta: el de los jugadores en la real y el de ensayo en un ensayo.
- La entrada se guarda como un evento `roster` con ref `entrada`, para no cambiar las reglas de Firebase. No se puede borrar: no entréis como un invitado en la partida real para probar.

## Pasos de la partida
- El paso 0 es la espera, del 1 al 9 van las tres fases y el 10 es el expediente.
- «Siguiente» añade un evento `step` con ref `juego` y el número del paso al que se va. Solo vale si es el inmediatamente posterior, así que dos toques o dos móviles no saltan ninguno.
- Los eventos `step` con ref `salto` son de las pruebas antiguas y se ignoran siempre. Las pantallas del final usan `step` sin ref.
- Las pistas de rescate y los mensajes viajan como `info`, y las misiones sorpresa como `flash`, para no cambiar las reglas de Firebase. `buy` y `sabotage` siguen permitidos allí, pero el juego los ignora.

## Límites conocidos
- Con el móvil bloqueado o la web cerrada no llegan avisos.
- Alguien con conocimientos técnicos y el enlace podría leer las respuestas.

## Forma de trabajar con Andrea
- Escribe en español.
- Andrea acepta ella misma los términos, permisos y cambios de seguridad.
