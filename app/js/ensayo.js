export function mountStrip({ onRestart }) {
  const strip = document.createElement('aside');
  strip.className = 'strip';
  strip.innerHTML = '<b>ENSAYO</b><button type="button" disabled>Empezar de nuevo</button>';
  const button = strip.querySelector('button');
  button.addEventListener('click', async () => {
    if (!confirm('¿Empezar el ensayo de nuevo? Todos los móviles conectados vuelven a la espera y se pierde lo que lleváis.')) return;
    button.disabled = true;
    try { await onRestart(); }
    finally { button.disabled = false; }
  });
  document.body.prepend(strip);
  document.body.classList.add('rehearsal');
  return { enable() { button.disabled = false; } };
}
