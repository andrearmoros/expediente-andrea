import { esc } from './game.js';

export function mountStrip({ onPerson, onGuests, onRestart }) {
  const strip = document.createElement('aside');
  strip.className = 'strip';
  strip.innerHTML = `<div><b>ENSAYO</b><select aria-label="Persona que ensayas" disabled></select></div>
    <div><button type="button" data-tool="guests" disabled>Que actúen los invitados</button><button type="button" data-tool="restart" disabled>Empezar de nuevo</button></div>`;
  const person = strip.querySelector('select');
  const buttons = [...strip.querySelectorAll('button')];
  let optionsHtml = '';

  person.addEventListener('change', () => {
    person.blur();
    onPerson(person.value);
  });
  const tool = (name, action) => {
    const button = strip.querySelector(`[data-tool="${name}"]`);
    button.addEventListener('click', async () => {
      button.disabled = true;
      try { await action(); }
      finally { button.disabled = false; }
    });
  };
  tool('guests', onGuests);
  tool('restart', async () => {
    if (confirm('¿Empezar el ensayo de nuevo? Todos los móviles conectados vuelven a la espera y se pierde lo que lleváis.')) await onRestart();
  });

  document.body.prepend(strip);
  document.body.classList.add('rehearsal');
  return {
    enable() { buttons.forEach(b => { b.disabled = false; }); },
    showPeople(people, current) {
      const html = (current ? '' : '<option value="" disabled>¿Quién eres?</option>') +
        people.map(a => `<option value="${a.id}">${esc(a.name)}</option>`).join('');
      const value = current?.id || '';
      const rebuilt = html !== optionsHtml;
      if (rebuilt) person.innerHTML = optionsHtml = html;
      if (rebuilt || person.value !== value && document.activeElement !== person) person.value = value;
      person.disabled = false;
    }
  };
}
