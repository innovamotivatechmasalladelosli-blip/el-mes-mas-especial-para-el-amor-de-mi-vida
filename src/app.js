const suffixes = ['K4M9','P7R2','V3N8','B6Q1','H9T4','C2W7','M5A3','R8J6','D1F9','Y4L2','G7X5','N3U8','Q6E1','T9B4','A2K7','W5P3','F8M6','J1R9','X4C2','L7V5','S3D8','E6Y1','U9G4','Z2H7','O5N3','I8Q6','C1T9','B4W2','M7F5','R3A8'];
const days = Array.from({ length: 30 }, (_, i) => ({ day: i + 1, code: `LUZ-${String(i + 1).padStart(2, '0')}-${suffixes[i]}`, unlocked: i < 2 }));
const entryPuzzles = [
  { kind: 'MENSAJE 1', prompt: 'Te dejo un mensajito. Fíjate en su primera letra: te amou', answer: 'T', letter: 'T', hint: 'Es la letra con que empieza el mensaje.' },
  { kind: 'MENSAJE 2 · BINARIO Y ASCII', prompt: 'Ocho bits esconden un carácter: “01000101”. Decodifícalo como ASCII; esa letra es la respuesta.', answer: 'E', letter: 'E', hint: 'Convierte el binario a decimal: 69. En la tabla ASCII, 69 corresponde a E.' },
  { kind: 'MENSAJE 3 · CIFRADO CÉSAR', prompt: '“BNPS” se cifró avanzando una posición en el alfabeto. Invierte el desplazamiento y escribe la inicial del mensaje.', answer: 'A', letter: 'A', hint: 'Retrocede cada letra una posición: B→A, N→M, P→O, S→R.' },
  { kind: 'MENSAJE 4 · JAPONÉS', prompt: '“愛してる” es una frase de amor. Tradúcela al español, elimina el espacio y escribe su cuarta letra.', answer: 'M', letter: 'M', hint: 'La traducción es “TE AMO”. Sin espacio: T, E, A, M, O.' },
  { kind: 'MENSAJE 5 · CÓDIGO MORSE', prompt: 'Tres rayas sin separación: “---”. Busca qué letra representa en Morse; será la última pieza.', answer: 'O', letter: 'O', hint: 'En la tabla Morse internacional, tres rayas consecutivas forman la O.' },
];
const entryUnlockKey = 'cajita30-entry-unlocked-v1';
const entryHintsKey = 'cajita30-entry-hints-used-v1';
const maxEntryHints = 2;
const entryCode = entryPuzzles.map((puzzle) => puzzle.letter).join('');
let entryUnlocked = localStorage.getItem(entryUnlockKey) === 'true';
let entryIndex = 0;
let entryTransitionPending = false;
const storedEntryHints = Number(localStorage.getItem(entryHintsKey));
let entryHintsUsed = Number.isFinite(storedEntryHints) ? Math.min(maxEntryHints, Math.max(0, storedEntryHints)) : 0;
const grid = document.querySelector('#day-grid');
const entryDialog = document.querySelector('#entry-dialog');
const dialog = document.querySelector('#redeem-dialog');
const content = document.querySelector('#modal-content');
const personDialog = document.querySelector('#person-dialog');
const personInput = document.querySelector('#person-input');
const personKey = 'cajita30-person-name';
const openingLogKey = 'cajita30-openings-by-person';
let person = localStorage.getItem(personKey) || '';
let redeemed = new Set();
let constellationCleanup = null;

function personSlug(name = person) { return encodeURIComponent(name.trim().toLocaleLowerCase('es')); }
function progressKey(name = person) { return `cajita30-redeemed:${personSlug(name)}`; }
function loadProgress() {
  try { redeemed = new Set(JSON.parse(localStorage.getItem(progressKey()) || '[]')); }
  catch { redeemed = new Set(); }
}
function normalizeEntryAnswer(value) {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/gi, '').toUpperCase();
}
function updateEntryLetters() {
  document.querySelector('#entry-letters').innerHTML = entryPuzzles.map((puzzle, index) => `<li class="${index < entryIndex ? 'is-revealed' : ''}" aria-label="${index < entryIndex ? `Letra ${index + 1}: ${puzzle.letter}` : `Letra ${index + 1} pendiente`}">${index < entryIndex ? puzzle.letter : '·'}</li>`).join('');
}
function updateEntryHintCount() {
  const remaining = maxEntryHints - entryHintsUsed;
  document.querySelector('#entry-hints-remaining').textContent = `${remaining} ${remaining === 1 ? 'pista disponible' : 'pistas disponibles'} para todo el reto`;
  const button = document.querySelector('#entry-hint-button');
  button.textContent = remaining ? `Pedir una pista (${remaining})` : 'Ya usaste tus dos pistas';
  button.disabled = remaining === 0;
}
function renderEntryStep() {
  const puzzleStage = document.querySelector('#entry-puzzle-stage');
  const finalStage = document.querySelector('#entry-final-stage');
  const feedback = document.querySelector('#entry-feedback');
  feedback.textContent = '';
  updateEntryLetters();
  if (entryIndex >= entryPuzzles.length) {
    puzzleStage.hidden = true;
    finalStage.hidden = false;
    document.querySelector('#entry-assembled-code').textContent = entryPuzzles.map((puzzle) => puzzle.letter).join(' · ');
    document.querySelector('#entry-code').value = '';
    document.querySelector('#entry-code').focus();
    return;
  }
  puzzleStage.hidden = false;
  finalStage.hidden = true;
  const puzzle = entryPuzzles[entryIndex];
  document.querySelector('#entry-progress').textContent = `MENSAJE ${entryIndex + 1} DE ${entryPuzzles.length}`;
  document.querySelector('#entry-kind').textContent = puzzle.kind;
  document.querySelector('#entry-prompt').textContent = puzzle.prompt;
  document.querySelector('#entry-hint').textContent = puzzle.hint;
  document.querySelector('#entry-hint').hidden = true;
  document.querySelector('#entry-hint-button').hidden = false;
  updateEntryHintCount();
  document.querySelector('#entry-answer').value = '';
  document.querySelector('#entry-answer').focus();
}
function finishEntry() {
  entryUnlocked = true;
  localStorage.setItem(entryUnlockKey, 'true');
  if (!person) savePerson('Dispositivo');
  entryDialog.close();
  if (location.hash) setTimeout(readHash, 80);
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
  if (secondConstellation) {
    const orientationApi = window.DeviceOrientationEvent;
    try {
      window.__cajitaOrientationPermission = typeof orientationApi?.requestPermission === 'function'
        ? orientationApi.requestPermission().then((permission) => permission === 'granted').catch(() => false)
        : Promise.resolve(Boolean(orientationApi));
    } catch { window.__cajitaOrientationPermission = Promise.resolve(false); }
  }
  constellationCleanup?.();
  constellationCleanup = null;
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
            <p class="letter-copy">Quería que este mes empezara con un detalle hecho pensando en ti. En cada espacio de esta cajita puse un pedacito de mi cariño, de nuestros recuerdos y de todo lo bonito que aún nos espera. No hace falta abrirlos todos hoy; ve a tu ritmo. Solo quería recordarte que haces mis días más lindos. Gracias por estar en mi vida. Te amou muchísimo, amotita.</p>
            <p class="letter-signature">Con mucho cariño,<br><strong>amotita.</strong> <span aria-hidden="true">♡</span></p>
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
        <p class="constellation-instruction" aria-hidden="true"></p>
        <div class="constellation-scene" id="constellation-scene-root" role="group" aria-label="Constelación interactiva de tres estrellas"><div class="orion-first-paint" aria-hidden="true"><i>✦</i><i>✦</i><i>✦</i><i>✦</i><i>✦</i><i>✦</i><i>✦</i><span>✦</span><span>✦</span><span>✦</span></div></div>
        <div class="constellation-discovery"><p id="constellation-note" aria-live="polite"></p><span id="constellation-count">0 / 3</span></div>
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
    import('./constellation-lite.js').then(({ mountConstellation }) => {
      if (!scene.isConnected || !dialog.open) return;
      constellationCleanup = mountConstellation(scene, (key, total) => {
        discovered.add(key);
        note.classList.remove('is-showing');
        window.requestAnimationFrame(() => {
          note.textContent = total === 3 ? 'Tres luces reunidas: una historia que sigue brillando.' : notes[key];
          note.classList.add('is-showing');
        });
        count.textContent = `${total} / 3`;
        if (total === 3) scene.classList.add('is-complete');
      });
    }).catch(() => {
      if (scene.isConnected) scene.insertAdjacentHTML('beforeend', '<p class="webgl-fallback" role="alert">Este dispositivo no pudo iniciar el cielo 3D. Las tres estrellas se pueden abrir con sus controles accesibles.</p>');
    });
  } else {
    content.innerHTML = `<div class="modal-icon">${unlocked ? '✿' : '⌑'}</div><p class="eyebrow">ESPACIO ${String(item.day).padStart(2,'0')} · UNA SORPRESITA</p><h2 id="surprise-title">${unlocked ? 'Un detallito<br>solo para ti' : 'Este espacio<br>guarda algo bonito'}</h2><p class="modal-description">${unlocked ? 'Aquí pronto aparecerá una sorpresa preparada especialmente para ti. Por ahora, este espacio ya es tuyo.' : 'Escanea el QR de este espacio o escribe su código para descubrir lo que guarda.'}</p>${unlocked ? `<div class="coming-soon"><span>✧</span><p>Una pequeña sorpresa viene en camino</p><small>Este regalito virtual se revelará aquí</small></div><button class="button button-primary modal-done" id="mark-seen">Guardar este momentito <span>♡</span></button>` : `<button class="button button-outline modal-done" id="enter-code">Tengo un código <span>↗</span></button>`}`;
  }
  dialog.setAttribute('aria-labelledby', firstLetter ? 'first-letter-title' : secondConstellation ? 'constellation-title' : 'surprise-title');
  dialog.showModal();
  dialog.addEventListener('close', () => { constellationCleanup?.(); constellationCleanup = null; }, { once: true });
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
    content.innerHTML = '<div class="modal-icon">?</div><p class="eyebrow">CÓDIGO NO VÁLIDO</p><h2 id="invalid-code-title">Revisa tu QR</h2><p class="modal-description">El código no corresponde a este espacio.</p><button class="button button-outline modal-done" id="back-home">Volver a la cajita</button>';
    dialog.setAttribute('aria-labelledby', 'invalid-code-title');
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
entryDialog.addEventListener('cancel', event => event.preventDefault());
document.querySelector('#entry-hint-button').addEventListener('click', event => {
  if (entryHintsUsed >= maxEntryHints) return;
  entryHintsUsed += 1;
  localStorage.setItem(entryHintsKey, String(entryHintsUsed));
  updateEntryHintCount();
  document.querySelector('#entry-hint').hidden = false;
  event.currentTarget.hidden = true;
});
document.querySelector('#entry-answer-form').addEventListener('submit', event => {
  event.preventDefault();
  if (entryTransitionPending) return;
  const puzzle = entryPuzzles[entryIndex];
  const feedback = document.querySelector('#entry-feedback');
  const answer = document.querySelector('#entry-answer');
  if (normalizeEntryAnswer(answer.value) !== normalizeEntryAnswer(puzzle.answer)) {
    feedback.textContent = 'Todavía no. Prueba otra vez o pide una pista.';
    feedback.classList.add('is-error');
    answer.select();
    return;
  }
  feedback.classList.remove('is-error');
  feedback.textContent = `¡Descifrado! Tu letra es ${puzzle.letter}.`;
  entryIndex += 1;
  updateEntryLetters();
  const submit = event.currentTarget.querySelector('button[type="submit"]');
  submit.disabled = true;
  entryTransitionPending = true;
  window.setTimeout(() => { renderEntryStep(); entryTransitionPending = false; submit.disabled = false; }, 950);
});
document.querySelector('#entry-code-form').addEventListener('submit', event => {
  event.preventDefault();
  const feedback = document.querySelector('#entry-feedback');
  if (normalizeEntryAnswer(document.querySelector('#entry-code').value) !== entryCode) {
    feedback.textContent = 'Esa clave no coincide con las letras que encontraste.';
    feedback.classList.add('is-error');
    document.querySelector('#entry-code').select();
    return;
  }
  feedback.classList.remove('is-error');
  feedback.textContent = 'La cajita se abre para ti…';
  finishEntry();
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
window.addEventListener('hashchange', () => { if (entryUnlocked && person) readHash(); });
if (!entryUnlocked) {
  entryDialog.showModal();
  renderEntryStep();
} else {
  if (!person) savePerson('Dispositivo');
  if (location.hash) setTimeout(readHash, 80);
}
