const suffixes = ['K4M9','P7R2','V3N8','B6Q1','H9T4','C2W7','M5A3','R8J6','D1F9','Y4L2','G7X5','N3U8','Q6E1','T9B4','A2K7','W5P3','F8M6','J1R9','X4C2','L7V5','S3D8','E6Y1','U9G4','Z2H7','O5N3','I8Q6','C1T9','B4W2','M7F5','R3A8'];
const days = Array.from({ length: 30 }, (_, i) => ({ day: i + 1, code: `LUZ-${String(i + 1).padStart(2, '0')}-${suffixes[i]}`, unlocked: i < 2 }));
const grid = document.querySelector('#day-grid');
const dialog = document.querySelector('#redeem-dialog');
const content = document.querySelector('#modal-content');
const personDialog = document.querySelector('#person-dialog');
const personInput = document.querySelector('#person-input');
const personKey = 'cajita30-person-name';
const openingLogKey = 'cajita30-openings-by-person';
let person = localStorage.getItem(personKey) || '';
let redeemed = new Set();

function personSlug(name = person) { return encodeURIComponent(name.trim().toLocaleLowerCase('es')); }
function progressKey(name = person) { return `cajita30-redeemed:${personSlug(name)}`; }
function loadProgress() {
  try { redeemed = new Set(JSON.parse(localStorage.getItem(progressKey()) || '[]')); }
  catch { redeemed = new Set(); }
}
let revealObserver = null;
function setupScrollReveal() {
  if (!('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  document.documentElement.classList.add('has-scroll-reveal');
  revealObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-revealed');
      revealObserver.unobserve(entry.target);
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -36px 0px' });
  document.querySelectorAll('.section-heading, .progress-row, .day-card, .grid-footnote, footer').forEach((target, index) => {
    target.classList.add('scroll-reveal');
    const delay = target.matches('.day-card') ? (index % 6) * 42 : (index % 4) * 48;
    target.style.setProperty('--reveal-delay', `${delay}ms`);
    revealObserver.observe(target);
  });
}
function renderDays() {
  grid.innerHTML = days.map(x => `<button class="day-card ${x.unlocked || redeemed.has(x.day) ? 'is-open' : 'is-locked'} ${redeemed.has(x.day) ? 'is-redeemed' : ''}" data-day="${x.day}" aria-label="Espacio ${x.day}${x.unlocked || redeemed.has(x.day) ? ', abierto' : ', cerrado'}"><span class="day-sprig">${x.day % 3 === 0 ? '✧' : x.day % 3 === 1 ? '✿' : '✦'}</span><span class="day-number">${String(x.day).padStart(2,'0')}</span><span class="day-status">${redeemed.has(x.day) ? 'descubierto' : x.unlocked ? 'para ti' : 'abrir con QR'}</span><span class="day-lock">${x.unlocked || redeemed.has(x.day) ? '♡' : '⌑'}</span></button>`).join('');
  const count = redeemed.size;
  document.querySelector('#progress-label').textContent = `${count} de 30 sorpresas descubiertas`;
  document.querySelector('#progress-bar').style.width = `${count / 30 * 100}%`;
  revealDayCards();
}
function revealDayCards() {
  if (!revealObserver) return;
  grid.querySelectorAll('.day-card').forEach((card, index) => {
    card.classList.add('scroll-reveal', 'is-revealed');
    card.style.setProperty('--reveal-delay', `${(index % 6) * 42}ms`);
  });
}
function recordOpening(day) {
  if (!person) return;
  redeemed.add(Number(day));
  localStorage.setItem(progressKey(), JSON.stringify([...redeemed]));
  let log;
  try { log = JSON.parse(localStorage.getItem(openingLogKey) || '[]'); }
  catch { log = []; }
  const exists = log.some(entry => entry.person.toLocaleLowerCase('es') === person.toLocaleLowerCase('es') && entry.day === Number(day));
  if (!exists) {
    log.push({ person, day: Number(day), openedAt: new Date().toISOString() });
    localStorage.setItem(openingLogKey, JSON.stringify(log));
  }
  renderDays();
}
function openDay(day, fromQR = false) {
  const item = days.find(x => x.day === Number(day));
  if (!item) return;
  const unlocked = item.unlocked || redeemed.has(item.day) || fromQR;
  if (unlocked) recordOpening(item.day);
  const firstLetter = unlocked && item.day === 1;
  const secondConstellation = unlocked && item.day === 2;
  dialog.classList.toggle('letter-modal', firstLetter);
  dialog.classList.toggle('constellation-modal', secondConstellation);
  if (firstLetter) {
    content.innerHTML = `
      <section class="letter-scene" aria-labelledby="first-letter-title">
        <p class="eyebrow letter-kicker">DÍA 01 · UN MENSAJITO PARA TI</p>
        <h2 class="letter-title" id="first-letter-title">Una cartita<br><em>para empezar</em></h2>
        <div class="letter-envelope">
          <div class="letter-envelope-back"></div>
          <article class="letter-paper">
            <span class="letter-paper-mark" aria-hidden="true">✦</span>
            <p class="letter-to">Para ti, con todo mi amor</p>
            <p class="letter-copy">Quería que este mes empezara con un detalle hecho pensando en ti. En cada espacio de esta cajita puse un pedacito de mi cariño, de nuestros recuerdos y de todo lo bonito que aún nos espera. No hace falta abrirlos todos hoy; ve a tu ritmo. Solo quería recordarte que haces mis días más lindos. Gracias por estar en mi vida. Te quiero muchísimo.</p>
            <p class="letter-signature">Con mucho cariño,<br><strong>te quiero.</strong> <span aria-hidden="true">♡</span></p>
          </article>
          <div class="letter-envelope-front"></div>
          <div class="letter-envelope-flap"></div>
          <span class="letter-seal" aria-hidden="true">♡</span>
          <span class="letter-sparkle letter-sparkle-one" aria-hidden="true">✦</span>
          <span class="letter-sparkle letter-sparkle-two" aria-hidden="true">✧</span>
          <span class="letter-envelope-shadow" aria-hidden="true"></span>
        </div>
        <p class="letter-hint">Un pequeño comienzo para este mes tan especial.</p>
      </section>
      <button class="button button-primary modal-done first-letter-button" id="mark-seen">Guardar este momentito <span>♡</span></button>`;
  } else if (secondConstellation) {
    content.innerHTML = `
      <section class="constellation-content" aria-labelledby="constellation-title">
        <p class="eyebrow constellation-kicker">DÍA 02 · CIELO DE INVIERNO</p>
        <h2 class="constellation-title" id="constellation-title">La constelación<br><em>de diciembre</em></h2>
        <p class="constellation-instruction">Toca las tres estrellas para despertar este cielo.</p>
        <div class="constellation-scene" role="group" aria-label="Constelación interactiva de tres estrellas">
          <div class="sky-aurora" aria-hidden="true"></div>
          <div class="gravity-lens" aria-hidden="true"><span class="gravity-streak gravity-streak-one"></span><span class="gravity-streak gravity-streak-two"></span><span class="gravity-streak gravity-streak-three"></span></div>
          <div class="planet-horizon" aria-hidden="true"><div class="moon-ridge-back"></div><div class="moon-ridge-front"></div></div>
          <svg class="constellation-lines" viewBox="0 0 400 260" preserveAspectRatio="none" aria-hidden="true"><path class="constellation-path" pathLength="1" d="M 96 106 L 200 62 L 304 106 Z" /></svg>
          <button class="constellation-star star-memory" type="button" data-star="memory" aria-label="Primera estrella: un recuerdo" aria-pressed="false"><span>✦</span></button>
          <button class="constellation-star star-admiration" type="button" data-star="admiration" aria-label="Segunda estrella: algo que admiro" aria-pressed="false"><span>✦</span></button>
          <button class="constellation-star star-wish" type="button" data-star="wish" aria-label="Tercera estrella: un deseo bonito" aria-pressed="false"><span>✦</span></button>
          <span class="constellation-heart" aria-hidden="true">♡</span>
          <span class="constellation-scene-caption">una pequeña luz para cada día</span>
        </div>
        <div class="constellation-discovery"><p id="constellation-note" aria-live="polite">Elige una estrella y descubre lo que guarda.</p><span id="constellation-count">0 de 3 luces</span></div>
      </section>
      <button class="button button-primary modal-done constellation-done" id="mark-seen">Guardar este momentito <span>♡</span></button>`;
    const notes = {
      memory: 'Hay recuerdos pequeños que siguen brillando cada vez que vuelvo a ellos.',
      admiration: 'Admiro esa forma tan tuya de volver especial hasta lo cotidiano.',
      wish: 'Deseo que nos esperen muchos días luminosos y momentos bonitos.'
    };
    const discovered = new Set();
    const scene = content.querySelector('.constellation-scene');
    const note = content.querySelector('#constellation-note');
    const count = content.querySelector('#constellation-count');
    content.querySelectorAll('.constellation-star').forEach(star => {
      star.addEventListener('click', () => {
        const key = star.dataset.star;
        if (discovered.has(key)) return;
        discovered.add(key);
        star.classList.add('is-lit');
        star.setAttribute('aria-pressed', 'true');
        note.classList.remove('is-showing');
        window.requestAnimationFrame(() => {
          note.textContent = discovered.size === 3 ? 'Tres luces reunidas: una historia que sigue brillando.' : notes[key];
          note.classList.add('is-showing');
        });
        count.textContent = `${discovered.size} de 3 luces`;
        if (discovered.size === 3) scene.classList.add('is-complete');
      });
    });
  } else {
    content.innerHTML = `<div class="modal-icon">${unlocked ? '✿' : '⌑'}</div><p class="eyebrow">ESPACIO ${String(item.day).padStart(2,'0')} · UNA SORPRESITA</p><h2>${unlocked ? 'Un detallito<br>solo para ti' : 'Este espacio<br>guarda algo bonito'}</h2><p class="modal-description">${unlocked ? 'Aquí pronto aparecerá una sorpresa preparada especialmente para ti. Por ahora, este espacio ya es tuyo.' : 'Escanea el QR de este espacio o escribe su código para descubrir lo que guarda.'}</p>${unlocked ? `<div class="coming-soon"><span>✧</span><p>Una pequeña sorpresa viene en camino</p><small>Este regalito virtual se revelará aquí</small></div><button class="button button-primary modal-done" id="mark-seen">Guardar este momentito <span>♡</span></button>` : `<button class="button button-outline modal-done" id="enter-code">Tengo un código <span>↗</span></button>`}`;
  }
  dialog.showModal();
  document.querySelector('#mark-seen')?.addEventListener('click', () => { recordOpening(item.day); dialog.close(); });
  document.querySelector('#enter-code')?.addEventListener('click', () => { dialog.close(); document.querySelector('#code-dialog').showModal(); });
}
function redeem(code, day) {
  const item = days.find(x => x.day === Number(day));
  if (!item || item.code !== String(code).trim().toUpperCase()) return false;
  openDay(item.day, true);
  return true;
}
function readHash() {
  const match = location.hash.match(/^#canjear\/(\d+)(?:\?codigo=([^&]+))?/);
  if (!match) return;
  const day = Number(match[1]);
  const code = decodeURIComponent(match[2] || '');
  if (!code) { openDay(day); return; }
  if (!redeem(code, day)) {
    content.innerHTML = '<div class="modal-icon">?</div><p class="eyebrow">CÓDIGO NO VÁLIDO</p><h2>Revisa tu QR</h2><p class="modal-description">El código no corresponde a este espacio.</p><button class="button button-outline modal-done" id="back-home">Volver a la cajita</button>';
    dialog.showModal();
    document.querySelector('#back-home').addEventListener('click', () => { dialog.close(); location.hash = ''; });
  }
}
function savePerson(name) {
  person = name.trim().slice(0, 40);
  localStorage.setItem(personKey, person);
  const storedProgress = localStorage.getItem(progressKey());
  if (storedProgress === null) {
    let previousProgress = [];
    try { previousProgress = JSON.parse(localStorage.getItem('cajita30-redeemed') || '[]'); } catch { previousProgress = []; }
    redeemed = new Set(previousProgress);
    localStorage.setItem(progressKey(), JSON.stringify([...redeemed]));
    if (redeemed.size) {
      let log = [];
      try { log = JSON.parse(localStorage.getItem(openingLogKey) || '[]'); } catch { log = []; }
      for (const day of redeemed) if (!log.some(entry => entry.day === Number(day) && entry.person.toLocaleLowerCase('es') === person.toLocaleLowerCase('es'))) log.push({ person, day: Number(day), openedAt: null, migrated: true });
      localStorage.setItem(openingLogKey, JSON.stringify(log));
    }
  } else loadProgress();
  renderDays();
}

grid.addEventListener('click', event => {
  const card = event.target.closest('[data-day]');
  if (card) openDay(card.dataset.day);
});
document.querySelector('#modal-close').addEventListener('click', () => dialog.close());
document.querySelector('#code-close').addEventListener('click', () => document.querySelector('#code-dialog').close());
document.querySelector('#code-form').addEventListener('submit', event => {
  event.preventDefault();
  const code = document.querySelector('#code-input').value.trim().toUpperCase();
  const item = days.find(x => x.code === code);
  if (!item) { document.querySelector('#form-error').textContent = 'Mmm, no encuentro ese código. Revisa las letras e inténtalo otra vez.'; return; }
  document.querySelector('#form-error').textContent = '';
  document.querySelector('#code-dialog').close();
  openDay(item.day, true);
});
document.querySelector('#person-form').addEventListener('submit', event => {
  event.preventDefault();
  const name = personInput.value.trim();
  if (!name) return;
  savePerson(name);
  personDialog.close();
  if (location.hash) readHash();
});
document.querySelector('#change-person').addEventListener('click', () => {
  personInput.value = person;
  personDialog.showModal();
  personInput.focus();
});
personDialog.addEventListener('cancel', event => { if (!person) event.preventDefault(); });
loadProgress();
renderDays();
setupScrollReveal();
window.addEventListener('hashchange', () => { if (person) readHash(); });
if (!person) personDialog.showModal();
else if (location.hash) setTimeout(readHash, 80);
