/* TALEN ATELIER — Scroll choreography, 3D stage mount, garment sizing, bag drawer & booking modal. */

import { registerRig, setVar, clamp, smoothstep, seg, onFrame, state, requestTick } from './engine.js';
import { createStage } from './gl.js';
import { FlowRibbons } from './scenes.js';
import { ATELIER_CONFIG, SIZE_MEASUREMENTS, GARMENTS } from './catalog.js';
import './nav.js';

const CAMERA_REF_MAX = 14800;
const BASE_KEYS = [
  { ref: 0,     pos: [-2.20, 0.35, 6.20],  look: [-0.80, 0.12, -0.80], fov: 38 },
  { ref: 2800,  pos: [-0.85, 0.25, 5.85],  look: [0.15, 0.08, -0.90],  fov: 39 },
  { ref: 5600,  pos: [0.65, 0.18, 5.65],   look: [1.05, 0.00, -1.00],  fov: 40 },
  { ref: 8600,  pos: [2.40, 0.10, 5.55],   look: [2.20, -0.05, -0.85], fov: 41 },
  { ref: 12200, pos: [1.10, 0.28, 6.80],   look: [0.50, 0.05, -1.00],  fov: 43 },
  { ref: 14800, pos: [0.00, 0.55, 12.60],  look: [0.00, 0.00, -1.20],  fov: 50 },
];

const CAMERA_KEYS = BASE_KEYS.map((k) => ({
  at: k.ref,
  pos: k.pos,
  look: k.look,
  fov: k.fov,
}));

function syncCameraKeyOffsets() {
  const max = Math.max(1, document.documentElement.scrollHeight - innerHeight);
  for (let i = 0; i < BASE_KEYS.length; i++) {
    CAMERA_KEYS[i].at = Math.round((BASE_KEYS[i].ref / CAMERA_REF_MAX) * max);
  }
}

/* ---------- Toast helper ---------- */
const toastEl = document.getElementById('live-toast');
let toastTimer = 0;
function showToast(msg) {
  if (!toastEl) return;
  toastEl.textContent = msg;
  toastEl.hidden = false;
  requestAnimationFrame(() => toastEl.classList.add('is-show'));
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toastEl.classList.remove('is-show');
    setTimeout(() => { toastEl.hidden = true; }, 260);
  }, 2400);
}

/* ---------- A1 Hero rig (P10 ATELIER 300px enter / 280px exit) ---------- */
const heroRig = document.querySelector('.rig.hero');
if (heroRig) {
  registerRig(heroRig, (s) => {
    const intro = state.reduced ? 0 : smoothstep(60, 340, s);
    setVar('--hero-y', (intro * -190).toFixed(1) + 'px');
    setVar('--hero-scale', (1 - intro * 0.07).toFixed(4));
    setVar('--hero-opacity', (1 - intro).toFixed(4));
    setVar('--sub-y', (intro * 86).toFixed(1) + 'px');
    setVar('--sub-opacity', (1 - intro).toFixed(4));
    const v = state.reduced ? { active: 0 } : seg(s, 0, 300, 620, 900);
    setVar('--veil-alpha', v.active.toFixed(4));
    setVar('--veil-top', (v.active * 0.25).toFixed(4));
    setVar('--veil-bottom', (v.active * 0.92).toFixed(4));
  });
}

/* ---------- A9 Silhouette study rig ---------- */
const studyRig = document.querySelector('.rig.study');
if (studyRig) {
  registerRig(studyRig, (s) => {
    const rev = state.reduced ? 1 : smoothstep(0, 300, s);
    setVar('--plate-reveal', rev.toFixed(4));
    setVar('--plate-y', ((1 - rev) * 26).toFixed(1) + 'px');
    setVar('--plate-scale', (1.06 - rev * 0.06).toFixed(4));
    setVar('--plate-sat', (0.72 + rev * 0.28).toFixed(3));
    setVar('--plate-bright', (0.88 + rev * 0.12).toFixed(3));
  });
}

/* ---------- A3 Sticky horizontal capsule rail + jump pills ---------- */
const railRig = document.querySelector('.rig.rail');
if (railRig) {
  const N = 4;
  const jumpBtns = [...railRig.querySelectorAll('.rail-jump')];
  registerRig(railRig, (s, len) => {
    if (state.reduced || matchMedia('(max-width: 1100px)').matches) {
      setVar('--rail-x', '0px');
      setVar('--rail-p', '100%');
      return;
    }
    const p = clamp(s / len);
    setVar('--rail-x', `${(-p * (N - 1) * 72).toFixed(2)}vw`);
    setVar('--rail-p', `${(p * 100).toFixed(1)}%`);
    const activeIdx = Math.min(N - 1, Math.round(p * (N - 1)));
    jumpBtns.forEach((b, i) => b.classList.toggle('is-active', i === activeIdx));
  });

  jumpBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.dataset.railJump || 0);
      const top = railRig.getBoundingClientRect().top + scrollY;
      const len = Math.max(1, railRig.offsetHeight - innerHeight);
      const targetY = top + (idx / (N - 1)) * len;
      window.scrollTo({ top: targetY, behavior: state.reduced ? 'auto' : 'smooth' });
    });
  });
}

/* ---------- A5 Process-spine vertical fill ---------- */
const spineRig = document.querySelector('.rig.spine-rig');
if (spineRig) {
  const spine = spineRig.querySelector('.spine');
  const steps = [...spineRig.querySelectorAll('.spine-step')];
  registerRig(spineRig, (s, len) => {
    if (!spine) return;
    const p = state.reduced ? 1 : smoothstep(0, len, s);
    spine.style.setProperty('--fill', (p * 100).toFixed(1) + '%');
    steps.forEach((step, idx) => step.classList.toggle('is-active', state.reduced || p >= idx * 0.25));
  });
}

/* ---------- A4 Material standards ladder ---------- */
const ladderSection = document.getElementById('standards');
if (ladderSection) {
  const rows = [...ladderSection.querySelectorAll('.ladder-row')];
  let ladderTop = 0;
  const measureLadder = () => {
    ladderTop = ladderSection.getBoundingClientRect().top + scrollY;
  };
  measureLadder();
  addEventListener('resize', measureLadder, { passive: true });
  if (document.fonts?.ready) document.fonts.ready.then(measureLadder);
  onFrame((st) => {
    const localS = Math.max(0, st.scroll - ladderTop + innerHeight * 0.72);
    rows.forEach((el, i) => el.classList.toggle('in', st.reduced || localS > i * 90));
  });
}

/* ---------- A28 Lookbook category filtering ---------- */
const galleryEl = document.querySelector('.gallery');
const filterBtns = [...document.querySelectorAll('.filter-chip')];
if (galleryEl && filterBtns.length) {
  const cards = [...galleryEl.querySelectorAll('.gal-item')];
  filterBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const cat = btn.dataset.filter || 'all';
      filterBtns.forEach((b) => {
        const active = b === btn;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-pressed', String(active));
      });
      galleryEl.dataset.filtered = cat === 'all' ? 'false' : 'true';
      cards.forEach((card) => {
        const show = cat === 'all' || card.dataset.cat === cat;
        card.classList.toggle('is-hidden', !show);
        if (show) card.classList.add('in');
      });
      syncCameraKeyOffsets();
    });
  });
}

/* ---------- Shared Selection Bag State (localStorage) ---------- */
const BAG_KEY = 'talen_atelier_selection_v1';
let bag = [];
try {
  const saved = JSON.parse(localStorage.getItem(BAG_KEY) || '[]');
  if (Array.isArray(saved)) bag = saved;
} catch { bag = []; }

const bagToggle = document.getElementById('bag-toggle');
const bagCountEl = document.getElementById('bag-count');
const bagDrawer = document.getElementById('bag-drawer');
const bagItemsEl = document.getElementById('bag-items');
const bagFootEl = document.getElementById('bag-foot');
const bagStatusEl = document.getElementById('bag-status');
const bagCloseBtn = document.getElementById('bag-close');

function persistBag() {
  try { localStorage.setItem(BAG_KEY, JSON.stringify(bag)); } catch {}
}

function formatSelectionLines() {
  return bag.map((item, i) => `${i + 1}. ${item.title} — Size ${item.size} (${item.shade})`).join('\n');
}

function renderBag() {
  if (bagCountEl) {
    bagCountEl.textContent = String(bag.length);
    bagCountEl.classList.toggle('has-items', bag.length > 0);
  }
  if (!bagItemsEl || !bagFootEl) return;
  if (!bag.length) {
    bagItemsEl.innerHTML = `
      <div class="bag-empty">
        <p>Your studio selection is currently empty.</p>
        <a class="ghost ghost-sm" href="#lookbook" id="bag-browse-link">Browse Lookbook</a>
      </div>`;
    bagFootEl.hidden = true;
    const browseLink = document.getElementById('bag-browse-link');
    browseLink?.addEventListener('click', () => closeDrawer());
    return;
  }
  bagFootEl.hidden = false;
  bagItemsEl.innerHTML = bag.map((item, i) => `
    <div class="bag-row">
      <img src="${item.image}" width="76" height="86" alt="${item.title}">
      <div>
        <h4>${item.title}</h4>
        <div class="bag-row-meta">Size ${item.size} · ${item.shade}</div>
      </div>
      <button type="button" class="bag-remove" data-bag-remove="${i}" aria-label="Remove ${item.title}">×</button>
    </div>
  `).join('');

  bagItemsEl.querySelectorAll('[data-bag-remove]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.dataset.bagRemove);
      bag.splice(idx, 1);
      persistBag();
      renderBag();
      showToast('Removed from selection');
    });
  });
}

function addToBag(garment, size, shade) {
  const exists = bag.find((x) => x.id === garment.id && x.size === size && x.shade === shade);
  if (!exists) {
    bag.push({
      id: garment.id,
      title: garment.railTitle,
      image: garment.image,
      size,
      shade,
    });
    persistBag();
    renderBag();
  }
  showToast(`${garment.railTitle} (${size}) added to Selection`);
}

renderBag();

/* ---------- Generic Modal / Drawer Focus Trap ---------- */
function attachTrap(container, onClose) {
  addEventListener('keydown', (e) => {
    if (container.hidden) return;
    if (e.key === 'Escape') { onClose(); return; }
    if (e.key !== 'Tab') return;
    const f = [...container.querySelectorAll('button:not([disabled]), a[href], input, select, textarea, [tabindex]:not([tabindex="-1"])')]
      .filter((el) => el.getClientRects().length > 0);
    if (!f.length) return;
    const first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });
}

/* ---------- A27 Garment Detail & Sizing Modal ---------- */
const modal = document.getElementById('lookbook-modal');
let activeGarment = GARMENTS[0];
let activeSize = '48 / M';
let activeShade = GARMENTS[0].swatches[0].name;
let modalTrigger = null;

function openGarmentModal(garmentOrId, triggerBtn) {
  if (!modal) return;
  const item = typeof garmentOrId === 'string'
    ? (GARMENTS.find((g) => g.id === garmentOrId) || GARMENTS[0])
    : garmentOrId;
  activeGarment = item;
  activeShade = item.swatches[0].name;
  modalTrigger = triggerBtn || document.activeElement;

  const mImg = modal.querySelector('#modal-img');
  const mTitle = modal.querySelector('#modal-title');
  const mDesc = modal.querySelector('#modal-desc');
  const mSpecs = modal.querySelector('#modal-specs');
  const mRelease = modal.querySelector('#modal-release');
  const mSwatches = modal.querySelector('#modal-swatches');
  const mShadeName = modal.querySelector('#modal-shade-name');
  const mClose = modal.querySelector('#modal-close');

  mImg.src = item.image;
  mImg.alt = item.alt;
  mRelease.textContent = item.releaseNote.toUpperCase();
  mTitle.textContent = item.lookTitle;
  mDesc.textContent = item.desc;
  mShadeName.textContent = activeShade;

  mSwatches.innerHTML = item.swatches.map((sw, idx) => `
    <button type="button" class="swatch-btn ${idx === 0 ? 'is-active' : ''}" style="--sw:${sw.hex}"
      aria-label="Select shade ${sw.name}" aria-pressed="${idx === 0 ? 'true' : 'false'}" data-shade="${sw.name}"></button>
  `).join('');

  mSwatches.querySelectorAll('.swatch-btn').forEach((swBtn) => {
    swBtn.addEventListener('click', () => {
      activeShade = swBtn.dataset.shade;
      mShadeName.textContent = activeShade;
      mSwatches.querySelectorAll('.swatch-btn').forEach((b) => {
        const on = b === swBtn;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-pressed', String(on));
      });
    });
  });

  mSpecs.innerHTML = item.specs
    .map(([k, v]) => `<li><span>${k}</span><strong>${v}</strong></li>`)
    .join('');

  updateSizeGuideText();

  modal.hidden = false;
  document.body.style.overflow = 'hidden';
  modal.classList.add('is-open');
  void modal.offsetWidth;
  mClose.focus({ preventScroll: true });
}

function closeGarmentModal() {
  if (!modal || modal.hidden) return;
  modal.classList.remove('is-open');
  document.body.style.overflow = '';
  setTimeout(() => { modal.hidden = true; }, 300);
  modalTrigger?.focus?.({ preventScroll: true });
}

const sizeBtns = modal ? [...modal.querySelectorAll('.size-pill')] : [];
const sizeGuideBtn = document.getElementById('size-guide-btn');
const sizeGuideBox = document.getElementById('size-guide-box');

function updateSizeGuideText() {
  if (!sizeGuideBox) return;
  const m = SIZE_MEASUREMENTS[activeSize] || SIZE_MEASUREMENTS['48 / M'];
  sizeGuideBox.innerHTML = `<strong>${activeSize} (${m.note}):</strong> Chest ${m.chest} · Shoulder ${m.shoulder} · Sleeve ${m.sleeve}`;
}

sizeBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    activeSize = btn.dataset.size || '48 / M';
    sizeBtns.forEach((b) => {
      const on = b === btn;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-pressed', String(on));
    });
    updateSizeGuideText();
  });
});

sizeGuideBtn?.addEventListener('click', () => {
  if (!sizeGuideBox) return;
  const next = sizeGuideBox.hidden;
  sizeGuideBox.hidden = !next;
  sizeGuideBtn.setAttribute('aria-expanded', String(next));
  updateSizeGuideText();
});

if (modal) {
  modal.querySelector('#modal-close')?.addEventListener('click', closeGarmentModal);
  modal.addEventListener('click', (e) => { if (e.target === modal) closeGarmentModal(); });
  attachTrap(modal, closeGarmentModal);

  modal.querySelector('#modal-add-bag')?.addEventListener('click', () => {
    addToBag(activeGarment, activeSize, activeShade);
    closeGarmentModal();
    openDrawer(modalTrigger);
  });

  modal.querySelector('#modal-book-btn')?.addEventListener('click', () => {
    const pieceNote = `${activeGarment.railTitle} — Size ${activeSize} (${activeShade})`;
    closeGarmentModal();
    openFittingModal(modalTrigger, pieceNote);
  });
}

document.querySelectorAll('.gal-item').forEach((btn, idx) => {
  btn.addEventListener('click', () => {
    const id = btn.dataset.garmentId;
    openGarmentModal(id || GARMENTS[idx], btn);
  });
});

document.querySelectorAll('[data-open-garment]').forEach((btn) => {
  btn.addEventListener('click', () => openGarmentModal(btn.dataset.openGarment, btn));
});

/* ---------- Selection Drawer Open / Close ---------- */
let drawerTrigger = null;
function openDrawer(triggerBtn) {
  if (!bagDrawer) return;
  drawerTrigger = triggerBtn || document.activeElement;
  bagStatusEl.textContent = '';
  renderBag();
  bagDrawer.hidden = false;
  document.body.style.overflow = 'hidden';
  bagToggle?.setAttribute('aria-expanded', 'true');
  bagDrawer.classList.add('is-open');
  void bagDrawer.offsetWidth;
  bagCloseBtn?.focus({ preventScroll: true });
}

function closeDrawer() {
  if (!bagDrawer || bagDrawer.hidden) return;
  bagDrawer.classList.remove('is-open');
  document.body.style.overflow = '';
  bagToggle?.setAttribute('aria-expanded', 'false');
  setTimeout(() => { bagDrawer.hidden = true; }, 320);
  drawerTrigger?.focus?.({ preventScroll: true });
}

if (bagDrawer) {
  bagToggle?.addEventListener('click', () => openDrawer(bagToggle));
  bagCloseBtn?.addEventListener('click', closeDrawer);
  bagDrawer.addEventListener('click', (e) => { if (e.target === bagDrawer) closeDrawer(); });
  attachTrap(bagDrawer, closeDrawer);

  document.getElementById('bag-to-fitting')?.addEventListener('click', () => {
    const lines = formatSelectionLines();
    closeDrawer();
    openFittingModal(bagToggle, lines);
  });

  document.getElementById('bag-copy')?.addEventListener('click', async () => {
    const text = `TALEN ATELIER — Studio Selection\n${formatSelectionLines()}`;
    try {
      await navigator.clipboard.writeText(text);
      bagStatusEl.textContent = 'Selection copied to clipboard.';
    } catch {
      bagStatusEl.textContent = 'Select & copy manually or proceed to Studio Request.';
    }
  });
}

/* ---------- Studio Appointment / Enquiry Modal ---------- */
const fittingModal = document.getElementById('fitting-modal');
const fittingClose = document.getElementById('fitting-close');
const fittingForm = document.getElementById('fitting-form');
const fittingError = document.getElementById('f-error');
const fittingReceipt = document.getElementById('f-receipt');
let fittingTrigger = null;

function openFittingModal(triggerBtn, prefillText = '') {
  if (!fittingModal) return;
  // Close mobile nav if triggered from mobile menu
  if (document.documentElement.classList.contains('is-open')) {
    document.getElementById('burger')?.click();
  }
  fittingTrigger = triggerBtn || document.activeElement;
  const notesEl = document.getElementById('f-notes');
  const existingBagLines = formatSelectionLines();
  if (notesEl) {
    notesEl.value = prefillText || existingBagLines || '';
  }
  if (fittingError) fittingError.hidden = true;
  if (fittingReceipt && fittingForm) {
    fittingReceipt.hidden = true;
    fittingForm.hidden = false;
  }
  fittingModal.hidden = false;
  document.body.style.overflow = 'hidden';
  fittingModal.classList.add('is-open');
  void fittingModal.offsetWidth;
  fittingClose?.focus({ preventScroll: true });
}

function closeFittingModal() {
  if (!fittingModal || fittingModal.hidden) return;
  fittingModal.classList.remove('is-open');
  document.body.style.overflow = '';
  setTimeout(() => { fittingModal.hidden = true; }, 300);
  fittingTrigger?.focus?.({ preventScroll: true });
}

document.querySelectorAll('[data-open-fitting]').forEach((btn) => {
  btn.addEventListener('click', () => openFittingModal(btn));
});

if (fittingModal && fittingForm) {
  fittingClose?.addEventListener('click', closeFittingModal);
  fittingModal.addEventListener('click', (e) => { if (e.target === fittingModal) closeFittingModal(); });
  attachTrap(fittingModal, closeFittingModal);

  document.getElementById('f-reset')?.addEventListener('click', () => {
    fittingForm.reset();
    if (fittingError) fittingError.hidden = true;
  });

  document.getElementById('f-back-edit')?.addEventListener('click', () => {
    fittingReceipt.hidden = true;
    fittingForm.hidden = false;
  });

  fittingForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = document.getElementById('f-name').value.trim();
    const email = document.getElementById('f-email').value.trim();
    const type = document.getElementById('f-type').value;
    const win = document.getElementById('f-day').value;
    const notes = document.getElementById('f-notes').value.trim();

    if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      fittingError.textContent = 'Please enter your name and a valid email address.';
      fittingError.hidden = false;
      return;
    }
    fittingError.hidden = true;

    const refCode = `TA-2026-${String(Math.floor(1000 + Math.random() * 9000))}`;
    const summaryText = [
      `Reference: ${refCode}`,
      `Type: ${type}`,
      `Window: ${win}`,
      `Name: ${name}`,
      `Email: ${email}`,
      `Selection / Notes:\n${notes || 'General studio visit & cloth viewing'}`,
    ].join('\n');

    if (ATELIER_CONFIG.bookingEndpoint) {
      try {
        const res = await fetch(ATELIER_CONFIG.bookingEndpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({ refCode, type, window: win, name, email, notes }),
        });
        if (res.ok) showToast('Request dispatched to TALEN ATELIER');
      } catch {
        showToast('Endpoint unreachable — prepared summary below');
      }
    }

    document.getElementById('f-ref').textContent = refCode;
    document.getElementById('f-summary').textContent = summaryText;
    document.getElementById('f-mailto').href =
      `mailto:${ATELIER_CONFIG.email}?subject=${encodeURIComponent(`${type} (${refCode})`)}&body=${encodeURIComponent(summaryText)}`;

    fittingForm.hidden = true;
    fittingReceipt.hidden = false;
  });

  document.getElementById('f-copy-receipt')?.addEventListener('click', async () => {
    const text = document.getElementById('f-summary').textContent;
    try {
      await navigator.clipboard.writeText(text);
      showToast('Request summary copied');
    } catch {
      showToast('Copy manually from the summary box');
    }
  });
}

addEventListener('pagehide', () => { document.body.style.overflow = ''; });

/* ---------- Two-frame .appear resilience check ---------- */
const markAppearDone = (el) => el.classList.add('is-in');
document.querySelectorAll('.appear').forEach((el) =>
  el.addEventListener('animationend', () => markAppearDone(el), { once: true }));
requestAnimationFrame(() => requestAnimationFrame(() => {
  document.querySelectorAll('.appear').forEach((el) => {
    const running = el.getAnimations?.().some((a) => a.playState === 'running' || a.playState === 'finished');
    if (!running) markAppearDone(el);
  });
}));

/* ---------- Mount 3D FlowRibbons Stage ---------- */
syncCameraKeyOffsets();
addEventListener('resize', syncCameraKeyOffsets, { passive: true });
if (document.fonts?.ready) document.fonts.ready.then(syncCameraKeyOffsets);

const stage = await createStage({
  canvas: '#gl',
  keys: CAMERA_KEYS,
  fogDensity: 0.032,
  bloom: 0,
  accent: 0xc85228,
  accent2: 0x161514,
  background: 0xf5efe6,
});
stage.add(FlowRibbons(stage));
requestTick();
