const days = Array.from({ length: 30 }, (_, i) => ({ day: i + 1, code: `LUZ-${String(i + 1).padStart(2, '0')}-${['K4M9','P7R2','V3N8','B6Q1','H9T4','C2W7','M5A3','R8J6','D1F9','Y4L2','G7X5','N3U8','Q6E1','T9B4','A2K7','W5P3','F8M6','J1R9','X4C2','L7V5','S3D8','E6Y1','U9G4','Z2H7','O5N3','I8Q6','C1T9','B4W2','M7F5','R3A8'][i]}`, unlocked: i < 2 }));
const redeemed = new Set(JSON.parse(localStorage.getItem('cajita30-redeemed') || '[]'));
const grid = document.querySelector('#day-grid');
const qrGrid = document.querySelector('#qr-grid');
const dialog = document.querySelector('#redeem-dialog');
const content = document.querySelector('#modal-content');

function esc(s) { return String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function redeemUrl(item) { return `${location.origin}${location.pathname}#canjear/${item.day}?codigo=${encodeURIComponent(item.code)}`; }
function renderDays() {
  grid.innerHTML = days.map(x => `<button class="day-card ${x.unlocked || redeemed.has(x.day) ? 'is-open' : 'is-locked'} ${redeemed.has(x.day) ? 'is-redeemed' : ''}" data-day="${x.day}" aria-label="Espacio ${x.day}${x.unlocked || redeemed.has(x.day) ? ', abierto' : ', cerrado'}"><span class="day-sprig">${x.day % 3 === 0 ? '✧' : x.day % 3 === 1 ? '✿' : '✦'}</span><span class="day-number">${String(x.day).padStart(2,'0')}</span><span class="day-status">${redeemed.has(x.day) ? 'descubierto' : x.unlocked ? 'para ti' : 'abrir con QR'}</span><span class="day-lock">${x.unlocked || redeemed.has(x.day) ? '♡' : '⌑'}</span></button>`).join('');
  const n = redeemed.size; document.querySelector('#progress-label').textContent = `${n} de 30 sorpresas descubiertas`; document.querySelector('#progress-bar').style.width = `${n / 30 * 100}%`;
}
function drawQR(canvas, text) { if (window.QRCode) QRCode.toCanvas(canvas, text, { width: 144, margin: 1, color: { dark: '#332749', light: '#ffffff' }, errorCorrectionLevel: 'M' }, err => { if (err) console.error(err); }); }
function renderQRs() {
  qrGrid.innerHTML = days.map(x => `<article class="qr-card"><div class="qr-canvas-wrap"><canvas id="qr-${x.day}" aria-label="Código QR para el día ${x.day}"></canvas></div><div class="qr-info"><div class="qr-day">ESPACIO ${String(x.day).padStart(2,'0')}</div><code>${x.code}</code><button class="download-link" data-download="${x.day}">Descargar QR ↓</button></div></article>`).join('');
  days.forEach(x => drawQR(document.querySelector(`#qr-${x.day}`), redeemUrl(x)));
}
function openDay(day, fromQR = false) {
  const item = days.find(x => x.day === Number(day)); if (!item) return;
  const unlocked = item.unlocked || redeemed.has(item.day) || fromQR;
  content.innerHTML = `<div class="modal-icon">${unlocked ? '✿' : '⌑'}</div><p class="eyebrow">ESPACIO ${String(item.day).padStart(2,'0')} · UNA SORPRESITA</p><h2>${unlocked ? 'Un detallito<br>solo para ti' : 'Este espacio<br>guarda algo bonito'}</h2><p class="modal-description">${unlocked ? 'Aquí pronto aparecerá una sorpresa preparada especialmente para ti. Por ahora, este espacio ya es tuyo.' : 'Escanea el QR de este espacio o escribe su código para descubrir lo que guarda.'}</p>${unlocked ? `<div class="coming-soon"><span>✧</span><p>Una pequeña sorpresa viene en camino</p><small>Este regalito virtual se revelará aquí</small></div><button class="button button-primary modal-done" id="mark-seen">Guardar este momentito <span>♡</span></button>` : `<button class="button button-outline modal-done" id="enter-code">Tengo un código <span>↗</span></button>`}`;
  if (fromQR && !item.unlocked) { redeemed.add(item.day); localStorage.setItem('cajita30-redeemed', JSON.stringify([...redeemed])); renderDays(); }
  dialog.showModal();
  document.querySelector('#mark-seen')?.addEventListener('click', () => { redeemed.add(item.day); localStorage.setItem('cajita30-redeemed', JSON.stringify([...redeemed])); renderDays(); dialog.close(); });
  document.querySelector('#enter-code')?.addEventListener('click', () => { dialog.close(); document.querySelector('#code-dialog').showModal(); });
}
function redeem(code, day) { const item = days.find(x => x.day === Number(day)); if (!item || item.code !== String(code).trim().toUpperCase()) return false; openDay(item.day, true); return true; }
grid.addEventListener('click', e => { const card = e.target.closest('[data-day]'); if (card) openDay(card.dataset.day); });
document.querySelector('#modal-close').addEventListener('click', () => dialog.close());
document.querySelector('#code-close').addEventListener('click', () => document.querySelector('#code-dialog').close());
document.querySelector('#code-form').addEventListener('submit', e => { e.preventDefault(); const raw = document.querySelector('#code-input').value.trim().toUpperCase(); const item = days.find(x => x.code === raw); if (!item) { document.querySelector('#form-error').textContent = 'Mmm, no encuentro ese código. Revisa las letras e inténtalo otra vez.'; return; } document.querySelector('#form-error').textContent = ''; document.querySelector('#code-dialog').close(); openDay(item.day, true); });
qrGrid.addEventListener('click', e => { const btn = e.target.closest('[data-download]'); if (!btn) return; const day = Number(btn.dataset.download); const canvas = document.querySelector(`#qr-${day}`); const a = document.createElement('a'); a.download = `cajita30-qr-${String(day).padStart(2,'0')}.png`; a.href = canvas.toDataURL('image/png'); a.click(); });
document.querySelector('#print-all').addEventListener('click', () => window.print());
function readHash() { const match = location.hash.match(/^#canjear\/(\d+)(?:\?codigo=([^&]+))?/); if (!match) return; const day = Number(match[1]); const code = decodeURIComponent(match[2] || ''); if (!code) { openDay(day); return; } if (!redeem(code, day)) { content.innerHTML = '<div class="modal-icon">?</div><p class="eyebrow">CÓDIGO NO VÁLIDO</p><h2>Revisa tu QR</h2><p class="modal-description">El código no corresponde a este espacio.</p><button class="button button-outline modal-done" id="back-home">Volver a la cajita</button>'; dialog.showModal(); document.querySelector('#back-home').addEventListener('click', () => { dialog.close(); location.hash = ''; }); } }
renderDays(); renderQRs();
window.addEventListener('hashchange', readHash); if (location.hash) setTimeout(readHash, 80);
