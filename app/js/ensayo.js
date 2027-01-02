import { esc } from './game.js';

const optionsOf = entries => entries.map(([value, label]) => `<option value="${value}">${esc(label)}</option>`).join('');

export function mountStrip({ onPerson, onGuests, onStep, onRestart }) {
  const strip = document.createElement('aside');
  strip.className = 'strip';
  strip.innerHTML = `<div><b>ENSAYO</b><select data-person aria-label="Persona que ensayas"></select><select data-step aria-label="Ir a un paso"><option value="">Ir a…</option></select></div>
    <div data-tools><button type="button" data-tool="guests">Que actúen los invitados</button><button type="button" data-tool="restart">Empezar de nuevo</button></div>
    <div data-progress role="status"></div>`;
  const person = strip.querySelector('[data-person]');
  const step = strip.querySelector('[data-step]');
  const tools = strip.querySelector('[data-tools]');
  const progress = strip.querySelector('[data-progress]');
  let optionsHtml = '';
  let connected = false, working = false;

  const sync = () => {
    for (const control of [step, ...tools.children]) control.disabled = !connected || working;
    person.disabled = !optionsHtml || !!progress.textContent;
    tools.hidden = !!progress.textContent;
    progress.hidden = !progress.textContent;
  };
  const work = async action => {
    working = true;
    sync();
    try { await action(); }
    finally { working = false; sync(); }
  };
  const tool = (name, action) => strip.querySelector(`[data-tool="${name}"]`).addEventListener('click', () => work(action));

  person.addEventListener('change', () => {
    person.blur();
    onPerson(person.value);
  });
  step.addEventListener('change', () => {
    const target = Number(step.value);
    step.value = '';
    step.blur();
    if (target) work(() => onStep(target));
  });
  tool('guests', onGuests);
  tool('restart', async () => {
    if (confirm('¿Empezar el ensayo de nuevo? Todos los móviles conectados vuelven a la espera y se pierde lo que lleváis.')) await onRestart();
  });

  sync();
  document.body.prepend(strip);
  document.body.classList.add('rehearsal');
  return {
    enable(steps) {
      step.insertAdjacentHTML('beforeend', optionsOf(steps));
      connected = true;
      sync();
    },
    showProgress(text) {
      progress.textContent = text;
      sync();
    },
    showPeople(people, current) {
      const html = (current ? '' : '<option value="" disabled>¿Quién eres?</option>') + optionsOf(people.map(a => [a.id, a.name]));
      const value = current?.id || '';
      const rebuilt = html !== optionsHtml;
      if (rebuilt) person.innerHTML = optionsHtml = html;
      if (rebuilt || person.value !== value && document.activeElement !== person) person.value = value;
      sync();
    }
  };
}
