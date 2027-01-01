# Operación Expediente Andrea

Juego web de una sola noche para el cumpleaños de Andrea (3 de enero de 2027). Los invitados, repartidos en dos agencias rivales, juegan cada uno desde su móvil.

- Qué es el juego y cómo se juega: `docs/juego.md`
- Vocabulario: `GLOSSARY.md`
- Archivos, pruebas y despliegue: `CONTEXTO.md`

## Antes de tocar nada

- **Un push a `main` publica la web** que usan los invitados. No lo hagas sin que te lo pidan.
- **El repositorio es público.** `contenido.mjs` contiene todas las soluciones y sorpresas. No las copies a documentación, issues, PR ni commits, y no las cuentes en el chat si no te las piden: quien pregunta puede ser un jugador.
- **No borres ni cambies `secreto.json`**: los enlaces repartidos dejarían de funcionar.
- Quien empezó el proyecto no es una persona técnica. Explica las cosas por lo que ocurre en la fiesta, no por el código, y pregunta cuando no esté clara la intención de una regla.
- Si cambias una regla, el horario o los puntos, actualiza `docs/juego.md` en el mismo cambio.
- Comprueba las reglas con `node cifrar.mjs` y después `node probar.mjs`.

## Agent skills

### Issue tracker

Las tareas viven en GitHub Issues de `andrearmoros/expediente-andrea`, que es público. See `docs/agents/issue-tracker.md`.

### Triage labels

Se usan las cinco etiquetas por defecto. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: `GLOSSARY.md` y `docs/adr/` en la raíz, más `docs/juego.md`. See `docs/agents/domain.md`.
