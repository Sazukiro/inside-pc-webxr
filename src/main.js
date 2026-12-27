import * as THREE from 'three';
import { CSS2DRenderer, CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { VRButton } from 'three/addons/webxr/VRButton.js';
import { VERSION } from './version.js';
import { PARTS, ORDER, REMOVABLE, QUIZ_TARGETS, SUBSYSTEMS } from './data.js';
import { TEXTS, fill } from './i18n.js';
import { createScene } from './scene.js';
import { playSound } from './audio.js';
import { createXRUI } from './xr_ui.js';
import { ARButton } from 'three/addons/webxr/ARButton.js';
import { createARUI } from './ar_ui.js';

const F = VERSION.features;
const params = new URLSearchParams(location.search);
const canvas = document.getElementById('scene');
const OLD_ORDER = ['cpu', 'ram', 'ssd', 'gpu', 'cooler'];
const LANG_KEY = 'vpk_lang';
// На телефонах оставляем только AR-кнопку: VR-кнопка Three.js встаёт на то же место.
const isMobileDevice = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || '') ||
  !!(navigator.userAgentData && navigator.userAgentData.mobile);

function safeGet(key) {
  try { return localStorage.getItem(key); } catch (e) { return null; }
}
function safeSet(key, value) {
  try { localStorage.setItem(key, value); } catch (e) {}
}

let savedLang = safeGet(LANG_KEY);
const forcedLang = params.get('lang');
let state;
state = {
  lang: (forcedLang === 'ru' || forcedLang === 'en') ? forcedLang : ((savedLang === 'ru' || savedLang === 'en') ? savedLang : 'ru'),
  started: false,
  selectedId: null,
  hoveredId: null,
  inspect: null,
  disassembly: { progress: 0, active: false },
  assembly: { active: false, index: 0, mistakes: 0, hints: 0, startedAt: 0, completed: false, completing: false },
  onboarding: { active: false, index: 0 },
  quiz: { active: false, index: 0, correct: 0, finished: false },
  xrAvailable: null,
  lastResult: null,
  bestTime: null,
  bestQuiz: null,
  workbenchAnim: null,
  grab: null,
  airflow: false,
  dataflow: false,
  subsystem: null,
  powered: false,
  helpOpen: false,
  arMode: false,
  arAvailable: null,
  arPlaced: false,
  arHasHit: false,
  arHitPoint: null,
  arHitYaw: 0,
  arHitSource: null,
  arSession: null
};
let T = TEXTS[state.lang];

if (F.persistence) {
  const t = safeGet('vpk_best_time');
  if (t) state.bestTime = Number(t);
  const q = safeGet('vpk_quiz_best');
  if (q) state.bestQuiz = Number(q);
}

let ctx;
try {
  ctx = createScene(canvas, {
    detailed: true,
    workbench: !!F.workbench,
    textures: !!F.textures,
    powerOn: !!F.powerOn,
    flow: !!F.flow,
    billboard: !!F.billboard
  });
} catch (err) {
  const fatal = document.getElementById('fatal');
  if (fatal) {
    fatal.hidden = false;
    fatal.textContent = T.error.webgl + (err && err.message ? ' ' + err.message : '');
  }
  throw err;
}

const { renderer, scene, camera, rig, controls, pcRoot, parts, hitboxes, tray, teleportMarkers,
        workbench, slots, monitor, flow, billboard, strip, room } = ctx;

const labelRenderer = new CSS2DRenderer();
labelRenderer.setSize(window.innerWidth, window.innerHeight);
labelRenderer.domElement.className = 'label-layer';
labelRenderer.domElement.style.position = 'absolute';
labelRenderer.domElement.style.top = '0';
labelRenderer.domElement.style.left = '0';
labelRenderer.domElement.style.pointerEvents = 'none';
labelRenderer.domElement.style.zIndex = '2';
document.getElementById('app').appendChild(labelRenderer.domElement);

let stats = null;
if (F.fps && window.Stats) {
  stats = new window.Stats();
  stats.showPanel(0);
  stats.dom.style.position = 'fixed';
  stats.dom.style.top = '16px';
  stats.dom.style.right = '18px';
  stats.dom.style.left = 'auto';
  stats.dom.style.zIndex = '6';
  document.body.appendChild(stats.dom);
}

const $ = (sel, root = document) => root.querySelector(sel);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmtTime = (ms) => {
  const s = Math.max(0, Math.floor(ms / 1000));
  return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
};
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const P = (id) => PARTS[id][state.lang];
const getOrder = () => (F.order7 ? ORDER : OLD_ORDER);

function sfx(name) { if (F.audio) playSound(name); }
function vibrate(pattern = 10) {
  if (!F.feedback) return;
  try {
    if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return;
    if (navigator.vibrate) navigator.vibrate(pattern);
  } catch (e) {}
}
function setVisible(obj, visible) {
  obj.visible = visible;
  if (obj.element) obj.element.style.display = visible ? '' : 'none';
}
function addPanel(className, x, y, z) {
  const el = document.createElement('div');
  el.className = 'world-panel ' + className;
  const obj = new CSS2DObject(el);
  obj.position.set(x, y, z);
  scene.add(obj);
  obj.visible = false;
  el.style.display = 'none';
  return { el, obj };
}

/* ------------------------------------------------------------------ */
/*  Пространственные панели, подписи, слоты                           */
/* ------------------------------------------------------------------ */
const menu = addPanel('menu-panel', -2.68, 2.55, 0.45);
const info = addPanel('info-panel', 2.55, 2.0, 0.55);
const step = addPanel('step-panel', -2.55, 2.55, 0.45);
const toast = addPanel('toast-bubble', 0, 3.2, 0.8);
const onboarding = addPanel('onboarding-panel', 0, 3.15, 0.8);
const help = addPanel('help-panel', 0, 2.7, 0.8);
const result = addPanel('result-panel', 0, 2.9, 0.8);
const quiz = addPanel('quiz-panel', 0, 2.9, 1.0);

// XR-панель: CanvasTexture, видимая только в WebXR (или в отладочном ?xrpreview=1).
let xrUI = null;
if (F.xrUI) {
  xrUI = createXRUI({
    scene, state, getT: () => T, getPart: P, getOrder, formatTime: fmtTime,
    version: VERSION.number,
    isHelpVisible: () => !!state.helpOpen,
    actions: {
      lang: switchLanguage,
      assembly: startAssembly,
      tutorial: () => showOnboarding(0),
      help: showHelp,
      disassemble: () => animateDisassembly(state.disassembly.progress > 0.5 ? 0 : 1),
      closeCard: clearSelection,
      'onboarding-next': () => {
        const n = T.xr.steps.length;
        if (state.onboarding.index + 1 >= n) endOnboarding();
        else showOnboarding(state.onboarding.index + 1);
      },
      'onboarding-skip': endOnboarding,
      'close-help': () => { state.helpOpen = false; setVisible(help.obj, false); },
      'quiz-again': () => { state.quiz = { active: true, index: 0, correct: 0, finished: false }; renderQuiz(); },
      'quiz-close': closeQuiz,
      'exit-assembly': exitAssembly,
      repeat: startAssembly,
      quiz: showQuiz,
      power: powerOn,
      free: exitAssembly
    }
  });
  if (params.get('xrpreview') === '1') xrUI.setVisible(true);
}

// Мобильный AR: DOM-overlay-интерфейс, маркер поверхности и возврат сцены после выхода.
let arUI = null;
let arReticle = null;
const arOrig = {
  position: pcRoot.position.clone(),
  rotation: pcRoot.rotation.clone(),
  scale: pcRoot.scale.clone(),
  background: scene.background,
  fog: scene.fog,
  clearColor: renderer.getClearColor(new THREE.Color()),
  clearAlpha: renderer.getClearAlpha(),
  billboardVisible: billboard ? billboard.mesh.visible : false
};

if (F.ar) {
  arReticle = new THREE.Mesh(
    new THREE.RingGeometry(0.075, 0.11, 40),
    new THREE.MeshBasicMaterial({ color: 0x2dd4bf, transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthTest: false })
  );
  arReticle.rotation.x = -Math.PI / 2;
  arReticle.visible = false;
  arReticle.renderOrder = 20;
  scene.add(arReticle);

  arUI = createARUI({
    root: document.getElementById('ar-overlay'),
    state, getT: () => T, getPart: P, getOrder, formatTime: fmtTime,
    version: VERSION.number,
    isHelpVisible: () => !!state.helpOpen,
    actions: {
      lang: switchLanguage,
      assembly: startAssembly,
      tutorial: () => showOnboarding(0),
      help: showHelp,
      disassemble: () => animateDisassembly(state.disassembly.progress > 0.5 ? 0 : 1),
      'onboarding-next': () => {
        const n = T.ar.steps.length;
        if (state.onboarding.index + 1 >= n) endOnboarding();
        else showOnboarding(state.onboarding.index + 1);
      },
      'onboarding-skip': endOnboarding,
      'close-help': () => { state.helpOpen = false; setVisible(help.obj, false); },
      'quiz-again': () => { state.quiz = { active: true, index: 0, correct: 0, finished: false }; renderQuiz(); },
      'quiz-close': closeQuiz,
      'exit-assembly': exitAssembly,
      repeat: startAssembly,
      quiz: showQuiz,
      power: powerOn,
      free: exitAssembly,
      arPlace: arPlaceModel,
      arSelect: arSelectByCenter,
      exitAR: endARSession
    }
  });
}

const trayLabelEl = document.createElement('div');
trayLabelEl.className = 'tray-label';
trayLabelEl.textContent = '';
const trayLabel = new CSS2DObject(trayLabelEl);
trayLabel.position.set(0, 1.08, 1.28);
scene.add(trayLabel);
trayLabel.visible = false;
trayLabelEl.style.display = 'none';

const partLabels = {};
for (const [id, part] of Object.entries(parts)) {
  const el = document.createElement('div');
  el.className = 'part-label';
  el.textContent = P(id).label;
  const obj = new CSS2DObject(el);
  obj.position.copy(part.userData.labelOffset);
  part.add(obj);
  partLabels[id] = obj;
}

const slotLabels = {};
if (F.workbench) {
  for (const id of Object.keys(slots)) {
    const el = document.createElement('div');
    el.className = 'slot-label';
    el.textContent = P(id).label;
    const obj = new CSS2DObject(el);
    obj.position.set(0, 0.06, 0);
    slots[id].add(obj);
    slotLabels[id] = obj;
  }
}

/* ------------------------------------------------------------------ */
/*  Язык, стартовый экран                                             */
/* ------------------------------------------------------------------ */
function renderStartScreen() {
  const el = document.getElementById('start-screen');
  if (!el) return;
  el.innerHTML = `<div class="start-card">
    <div class="start-kicker">${esc(T.start.kicker)}</div>
    <h1>${esc(T.start.title)}</h1>
    <p class="start-lead">${esc(T.start.lead)}</p>
    <div class="start-chips">${T.start.chips.map((c) => `<span>${esc(c)}</span>`).join('')}</div>
    <button id="start-btn" type="button">${esc(T.start.button)}</button>
    <p class="start-hint">${esc(T.start.hint)}</p>
    <div class="start-version">${esc(fill(T.start.version, { v: VERSION.number }))}</div>
  </div>`;
  const btn = document.getElementById('start-btn');
  if (btn) btn.addEventListener('click', () => startExperience());
}

function showLanguageScreen() {
  const ls = document.getElementById('lang-screen');
  if (ls) ls.hidden = false;
  const ss = document.getElementById('start-screen');
  if (ss) ss.classList.add('is-hidden');
}

function chooseLanguage(lang) {
  if (lang !== 'ru' && lang !== 'en') return;
  state.lang = lang;
  T = TEXTS[lang];
  safeSet(LANG_KEY, lang);
  const ls = document.getElementById('lang-screen');
  if (ls) ls.hidden = true;
  const ss = document.getElementById('start-screen');
  if (ss) ss.classList.remove('is-hidden');
  applyLanguage();
}

function switchLanguage() {
  state.lang = state.lang === 'ru' ? 'en' : 'ru';
  T = TEXTS[state.lang];
  safeSet(LANG_KEY, state.lang);
  applyLanguage();
  sfx('click');
}

function applyLanguage() {
  document.documentElement.lang = state.lang;
  document.title = T.meta.title;
  const bt = document.getElementById('brand-title');
  const bs = document.getElementById('brand-sub');
  if (bt) bt.textContent = T.brand.title;
  if (bs) bs.textContent = T.brand.subtitle;
  for (const [id, obj] of Object.entries(partLabels)) obj.element.textContent = P(id).label;
  for (const [id, obj] of Object.entries(slotLabels)) obj.element.textContent = P(id).label;
  if (billboard) billboard.setText(T.brand.title, T.brand.subtitle);
  if (monitor && state.powered) monitor.draw(T.power.biosLines, 'BIOS / POST');
  if (!state.started) renderStartScreen();
  if (state.started) {
    renderMenu();
    if (state.inspect && state.selectedId) renderInfo(state.selectedId, { inspectMode: true });
    else if (info.obj.visible && state.selectedId) renderInfo(state.selectedId);
    if (state.assembly.active) renderStepPanel();
    if (result.obj.visible) renderResult();
    if (state.quiz.active) renderQuiz();
    if (state.onboarding.active) showOnboarding(state.onboarding.index);
    if (help.obj.visible) showHelp();
  }
}

/* ------------------------------------------------------------------ */
/*  Звук и тосты                                                      */
/* ------------------------------------------------------------------ */
let toastTimer = null;
function showToast(text, kind = 'info', duration = 2600) {
  toast.el.textContent = text;
  toast.el.className = 'world-panel toast-bubble toast-' + kind;
  setVisible(toast.obj, true);
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => setVisible(toast.obj, false), duration);
}

/* ------------------------------------------------------------------ */
/*  Подсветка                                                         */
/* ------------------------------------------------------------------ */
function refreshGlow() {
  const order = getOrder();
  const neededId = state.assembly.active ? order[state.assembly.index] : null;
  const subsystem = state.subsystem ? SUBSYSTEMS.find((s) => s.id === state.subsystem) : null;
  for (const [id, part] of Object.entries(parts)) {
    const selected = state.selectedId === id;
    const hovered = state.hoveredId === id;
    const needed = neededId === id;
    const inSub = subsystem && subsystem.parts.includes(id);
    part.traverse((o) => {
      if (!o.isMesh || !o.material || o.material.emissive === undefined) return;
      if (o.material.userData && o.material.userData.baseEmissiveIntensity === undefined) {
        o.material.userData.baseEmissiveIntensity = o.material.emissiveIntensity;
      }
      const base = o.material.userData.baseEmissive || 0;
      const baseInt = o.material.userData.baseEmissiveIntensity || 1;
      if (needed) {
        o.material.emissive.setHex(0x8a5b00);
        o.material.emissiveIntensity = baseInt + 0.7;
      } else if (selected) {
        o.material.emissive.setHex(0x0f766e);
        o.material.emissiveIntensity = baseInt + 0.7;
      } else if (hovered) {
        o.material.emissive.setHex(0x0a3f3b);
        o.material.emissiveIntensity = baseInt + 0.45;
      } else if (inSub) {
        o.material.emissive.setHex(subsystem.color);
        o.material.emissiveIntensity = baseInt + 0.55;
      } else {
        o.material.emissive.setHex(base);
        o.material.emissiveIntensity = baseInt;
      }
    });
  }
  for (const [id, obj] of Object.entries(partLabels)) {
    obj.element.classList.toggle('is-selected', state.selectedId === id);
    obj.element.classList.toggle('is-hover', state.hoveredId === id);
    obj.element.classList.toggle('is-needed', neededId === id);
  }
}

/* ------------------------------------------------------------------ */
/*  Меню                                                              */
/* ------------------------------------------------------------------ */
function renderMenu() {
  const buttons = [];
  if (F.inspect) {
    buttons.push(`<button class="btn" data-action="inspect" ${state.selectedId ? '' : 'disabled'}>${esc(T.menu.inspect)}</button>`);
  }
  if (F.assembly) buttons.push(`<button class="btn btn-primary" data-action="assembly">${esc(T.menu.assembly)}</button>`);
  if (F.spatialUI) buttons.push(`<button class="btn" data-action="onboarding">${esc(T.menu.onboarding)}</button>`);
  buttons.push(`<button class="btn" data-action="help">${esc(T.menu.help)}</button>`);
  buttons.push(`<button class="btn" data-action="reset">${esc(T.menu.reset)}</button>`);

  let html = `<div class="panel-kicker">${esc(T.menu.kicker)}</div><h2>${esc(T.menu.heading)}</h2>`;
  html += `<div class="button-grid">${buttons.join('')}</div>`;
  if (F.disassembly) {
    const pct = Math.round(state.disassembly.progress * 100);
    html += `<div class="range-block">
      <div class="range-label"><span>${esc(T.menu.disassembly)}</span><b id="explode-value">${pct}%</b></div>
      <input id="explode-range" type="range" min="0" max="100" step="1" value="${pct}" aria-label="${esc(T.menu.disassembly)}">
      <div class="range-actions">
        <button class="btn btn-small" data-action="explode-on">${esc(T.menu.explodeOn)}</button>
        <button class="btn btn-small" data-action="explode-off">${esc(T.menu.explodeOff)}</button>
      </div>
    </div>`;
  }
  if (F.flow) {
    html += `<div class="flow-row">
      <button class="btn btn-small ${state.airflow ? 'btn-on' : ''}" data-action="airflow">${esc(T.menu.airflow)}: ${esc(state.airflow ? T.flow.on : T.flow.off)}</button>
      <button class="btn btn-small ${state.dataflow ? 'btn-on' : ''}" data-action="dataflow">${esc(T.menu.dataflow)}: ${esc(state.dataflow ? T.flow.on : T.flow.off)}</button>
    </div>`;
  }
  if (F.subsystems) {
    html += `<div class="menu-section-title">${esc(T.menu.subsystems)}</div><div class="subsystem-grid">`;
    for (const s of SUBSYSTEMS) {
      html += `<button class="btn btn-small ${state.subsystem === s.id ? 'btn-on' : ''}" data-action="subsystem" data-id="${s.id}">${esc(T.subsystem[s.id])}</button>`;
    }
    html += `</div>`;
  }
  html += `<div class="button-row"><button class="btn btn-small" data-action="lang">${esc(T.menu.switchLang)}</button></div>`;
  if (F.xr) {
    const xrText = state.xrAvailable === null ? T.menu.xrChecking : (state.xrAvailable ? T.menu.xrAvailable : T.menu.xrUnavailable);
    html += `<div class="menu-status">${esc(xrText)}</div>`;
  }
  html += `<div class="menu-foot">${esc(fill(T.menu.version, { v: VERSION.number }))}</div>`;
  menu.el.innerHTML = html;
}

function updateExplodeUI() {
  const pct = Math.round(state.disassembly.progress * 100);
  const slider = $('#explode-range', menu.el);
  const label = $('#explode-value', menu.el);
  if (slider) slider.value = String(pct);
  if (label) label.textContent = pct + '%';
}

/* ------------------------------------------------------------------ */
/*  Информационная карточка                                           */
/* ------------------------------------------------------------------ */
function renderInfo(id, opts = {}) {
  const d = P(id);
  if (!d) return;
  const facts = d.facts.map((f) => `<li>${esc(f)}</li>`).join('');
  let actions = '';
  if (opts.inspectMode) {
    actions = `<div class="info-note">${esc(T.info.inspectHint)}</div>
      <div class="button-row"><button class="btn btn-primary" data-action="end-inspect">${esc(T.info.back)}</button></div>`;
  } else {
    if (F.inspect) actions += `<div class="button-row"><button class="btn btn-primary" data-action="inspect">${esc(T.info.inspect)}</button></div>`;
    actions += `<div class="button-row"><button class="btn btn-small" data-action="close-info">${esc(T.info.close)}</button></div>`;
  }
  info.el.innerHTML = `
    <div class="panel-kicker">${esc(d.tag)}</div>
    <h2>${esc(d.title)}</h2>
    <p>${esc(d.description)}</p>
    <ul class="facts">${facts}</ul>
    ${actions}`;
  setVisible(info.obj, true);
}

function selectPart(id) {
  if (!F.selection || !PARTS[id] || !parts[id]) return;
  if (state.inspect) return;
  state.selectedId = id;
  renderInfo(id);
  focusCameraOn(id);
  refreshGlow();
  renderMenu();
  sfx('select');
  vibrate(8);
}

function clearSelection() {
  if (state.inspect) return;
  state.selectedId = null;
  setVisible(info.obj, false);
  refreshGlow();
  renderMenu();
}

/* ------------------------------------------------------------------ */
/*  Фокус камеры (v2.0+)                                              */
/* ------------------------------------------------------------------ */
let focusAnim = null;
function focusCameraOn(id) {
  if (!F.cameraFocus || !parts[id] || state.arMode) return;
  const box = new THREE.Box3().setFromObject(parts[id]);
  if (box.isEmpty()) return;
  focusAnim = { from: controls.target.clone(), to: box.getCenter(new THREE.Vector3()), start: performance.now(), duration: 500 };
}
function resetView() {
  focusAnim = null;
  if (state.inspect) endInspect();
  controls.reset();
  controls.update();
}

/* ------------------------------------------------------------------ */
/*  Осмотр                                                            */
/* ------------------------------------------------------------------ */
function startInspect(id) {
  if (!F.inspect || !id || !parts[id] || state.inspect || state.assembly.active) return;
  if (state.disassembly.progress > 0.001) setExplode(0, { silent: true });
  const part = parts[id];
  const savedTarget = controls.target.clone();
  const viewDir = camera.position.clone().sub(controls.target).normalize();
  const dist = camera.position.distanceTo(controls.target);
  const spot = controls.target.clone().addScaledVector(viewDir, dist * 0.48);
  const saved = { parent: part.parent, position: part.position.clone(), quaternion: part.quaternion.clone() };
  state.inspect = { id, saved, savedTarget };
  focusAnim = null;
  scene.attach(part);
  part.position.copy(spot);
  controls.target.copy(spot);
  controls.enabled = false;
  controls.update();
  state.selectedId = id;
  setVisible(menu.obj, false);
  renderInfo(id, { inspectMode: true });
  refreshGlow();
  sfx('select');
}

function endInspect() {
  if (!state.inspect) return;
  const s = state.inspect;
  const part = parts[s.id];
  s.saved.parent.add(part);
  part.position.copy(s.saved.position);
  part.quaternion.copy(s.saved.quaternion);
  controls.target.copy(s.savedTarget);
  controls.enabled = true;
  controls.update();
  state.inspect = null;
  inspectDrag = null;
  setVisible(menu.obj, true);
  renderInfo(s.id);
  renderMenu();
  refreshGlow();
  sfx('click');
}

/* ------------------------------------------------------------------ */
/*  Разборка (Workbench v2.1+; v2.0 — старое смещение)                */
/* ------------------------------------------------------------------ */
function applyWorkbench(progress) {
  for (const id of REMOVABLE) {
    const part = parts[id];
    if (!part || !part.userData.table) continue;
    const a = part.userData.assembled;
    const b = part.userData.table;
    const t = clamp01(progress);
    part.position.lerpVectors(a.position, b.position, t);
    part.position.y += Math.sin(Math.PI * t) * 0.22;
    part.quaternion.slerpQuaternions(a.quaternion, b.quaternion, t);
  }
}

function setExplode(v, opts = {}) {
  if (state.inspect || state.assembly.active) return;
  state.disassembly.progress = clamp01(v);
  state.disassembly.active = state.disassembly.progress > 0.001;
  if (F.workbench) {
    applyWorkbench(state.disassembly.progress);
    for (const id of REMOVABLE) if (parts[id]) parts[id].userData.onTable = state.disassembly.progress > 0.5;
  } else {
    for (const [id, part] of Object.entries(parts)) {
      const a = part.userData.assembled;
      part.position.copy(a.position).addScaledVector(part.userData.explodeOffset, state.disassembly.progress);
      part.quaternion.copy(a.quaternion);
    }
  }
  updateExplodeUI();
  if (!opts.silent) sfx('click');
}

function animateDisassembly(target) {
  if (!F.workbench) { setExplode(target); return; }
  if (state.inspect || state.assembly.active) return;
  state.workbenchAnim = { from: state.disassembly.progress, to: target, start: performance.now(), duration: 800 };
  sfx('click');
}

function updateWorkbenchAnim(now) {
  const a = state.workbenchAnim;
  if (!a) return;
  const t = clamp01((now - a.start) / a.duration);
  const e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
  const v = a.from + (a.to - a.from) * e;
  setExplode(v, { silent: true });
  if (t >= 1) {
    state.workbenchAnim = null;
    if (a.to === 0) sfx('drop'); else sfx('grab');
  }
}

/* ------------------------------------------------------------------ */
/*  Сборка по шагам                                                    */
/* ------------------------------------------------------------------ */
function setPartAssembled(id) {
  const part = parts[id];
  const a = part.userData.assembled;
  part.position.copy(a.position);
  part.quaternion.copy(a.quaternion);
  part.userData.onTable = false;
}

function setPartToDisplay(id, onTable = true) {
  const part = parts[id];
  if (!part) return;
  const d = F.workbench ? part.userData.table : part.userData.tray;
  if (!d) return;
  part.position.copy(d.position);
  part.quaternion.copy(d.quaternion);
  part.userData.onTable = onTable;
}

function tweenPart(id, toPos, toQuat, duration = 420, onDone = null) {
  const part = parts[id];
  animations.push({
    part, fromPos: part.position.clone(), toPos: toPos.clone(),
    fromQuat: part.quaternion.clone(), toQuat: toQuat.clone(),
    start: performance.now(), duration, onDone
  });
}

function installAssemblyPart(id, instant = false, onDone = null) {
  const part = parts[id];
  const a = part.userData.assembled;
  part.userData.onTable = false;
  if (instant) {
    part.position.copy(a.position);
    part.quaternion.copy(a.quaternion);
    if (onDone) onDone();
    return;
  }
  tweenPart(id, a.position, a.quaternion, 420, onDone);
}

function startAssembly() {
  if (!F.assembly || state.assembly.active) return;
  if (state.inspect) endInspect();
  state.onboarding.active = false;
  state.selectedId = null;
  state.hoveredId = null;
  state.assembly = { active: true, index: 0, mistakes: 0, hints: 0, startedAt: performance.now(), completed: false, completing: false };
  state.lastResult = null;
  state.powered = false;
  setPoweredVisuals(false);
  if (monitor) monitor.draw([], 'BIOS / POST');
  state.workbenchAnim = null;
  state.subsystem = null;
  if (F.workbench) state.disassembly.progress = 0;
  const order = getOrder();
  for (const id of order) setPartToDisplay(id, true);
  if (F.workbench) {
    state.disassembly.active = false;
    workbench.visible = true;
  } else {
    tray.visible = true;
  }
  for (const id of REMOVABLE) {
    if (!order.includes(id)) {
      if (parts[id]) setPartAssembled(id);
    }
  }
  if (trayLabel) { trayLabel.visible = false; trayLabelEl.style.display = 'none'; }
  setVisible(menu.obj, false);
  setVisible(info.obj, false);
  setVisible(result.obj, false);
  setVisible(quiz.obj, false);
  setVisible(onboarding.obj, false);
  setVisible(help.obj, false);
  setVisible(step.obj, true);
  renderStepPanel();
  refreshGlow();
  clearInterval(asmTimer);
  asmTimer = setInterval(updateStepTime, 500);
  sfx('start');
}

function updateStepTime() {
  const el = document.getElementById('asm-time');
  if (el) el.textContent = fmtTime(performance.now() - state.assembly.startedAt);
}

function renderStepPanel() {
  if (!state.assembly.active) return;
  const order = getOrder();
  const id = order[state.assembly.index];
  if (!id) return;
  const d = P(id);
  step.el.innerHTML = `
    <div class="panel-kicker">${esc(fill(T.step.kicker, { i: state.assembly.index + 1, n: order.length }))}</div>
    <h2>${esc(d.title)}</h2>
    <p>${esc(d.hint)}</p>
    <div class="step-stats">
      <span>${esc(T.step.time)} <b id="asm-time">${fmtTime(performance.now() - state.assembly.startedAt)}</b></span>
      <span>${esc(T.step.errors)} <b>${state.assembly.mistakes}</b></span>
      <span>${esc(T.step.hints)} <b>${state.assembly.hints}</b></span>
    </div>
    <div class="button-row">
      <button class="btn btn-small" data-action="hint">${esc(T.step.hintBtn)}</button>
      <button class="btn btn-small" data-action="cancel-assembly">${esc(T.step.exit)}</button>
    </div>`;
}

function onAssemblyPartClick(id) {
  if (!state.assembly.active || state.assembly.completing) return;
  const order = getOrder();
  const needed = order[state.assembly.index];
  if (!needed) return;
  if (id === needed) {
    state.assembly.completing = true;
    installAssemblyPart(id, false, () => {
      if (!state.assembly.active) return;
      state.assembly.completing = false;
      state.assembly.index++;
      if (state.assembly.index >= order.length) {
        finishAssembly();
      } else {
        sfx('success');
        vibrate(15);
        showToast(fill(T.toast.installed, { name: P(id).title }), 'success');
        renderStepPanel();
        refreshGlow();
      }
    });
  } else {
    state.assembly.mistakes++;
    sfx('error');
    vibrate(30);
    showToast(fill(T.toast.wrong, { name: P(id).title, need: P(needed).title }), 'error');
    renderStepPanel();
  }
}

function finishAssembly() {
  clearInterval(asmTimer);
  asmTimer = null;
  const timeMs = performance.now() - state.assembly.startedAt;
  const mistakes = state.assembly.mistakes;
  const hints = state.assembly.hints;
  const score = Math.max(0, 100 - mistakes * 5 - hints * 10);
  state.lastResult = { timeMs, mistakes, hints, score };
  state.assembly.completed = true;
  state.assembly.active = false;
  state.assembly.completing = false;
  setVisible(step.obj, false);
  renderResult();
  setVisible(result.obj, true);
  sfx('success');
  vibrate([15, 30, 20]);
  if (F.persistence) {
    try {
      if (!state.bestTime || timeMs < state.bestTime) {
        state.bestTime = timeMs;
        safeSet('vpk_best_time', String(Math.round(timeMs)));
      }
    } catch (e) {}
  }
}

function renderResult() {
  const r = state.lastResult;
  if (!r) return;
  let html = `<div class="panel-kicker">${esc(T.result.kicker)}</div>
    <h2>${esc(T.result.heading)}</h2>
    <div class="result-stats">
      <div><span>${esc(T.result.time)}</span><b>${fmtTime(r.timeMs)}</b></div>
      <div><span>${esc(T.result.errors)}</span><b>${r.mistakes}</b></div>
      <div><span>${esc(T.result.hints)}</span><b>${r.hints}</b></div>
      <div><span>${esc(T.result.score)}</span><b>${r.score}</b></div>
    </div>`;
  if (F.persistence && state.bestTime) html += `<div class="result-best">${esc(fill(T.result.best, { time: fmtTime(state.bestTime) }))}</div>`;
  if (F.powerOn) {
    if (state.powered) html += `<div class="result-power-on">${esc(T.power.ok)}</div>`;
    else {
      html += `<div class="result-hint">${esc(T.result.powerHint)}</div>`;
      html += `<button class="btn btn-primary" data-action="power">${esc(T.result.power)}</button>`;
    }
  }
  if (F.quiz) html += `<button class="btn btn-primary" data-action="start-quiz">${esc(T.result.quiz)}</button>`;
  html += `<div class="button-row">
    <button class="btn" data-action="repeat-assembly">${esc(T.result.repeat)}</button>
    <button class="btn btn-small" data-action="free-mode">${esc(T.result.free)}</button>
  </div>`;
  result.el.innerHTML = html;
}

function exitAssembly() {
  clearInterval(asmTimer);
  asmTimer = null;
  state.assembly.active = false;
  state.assembly.completed = false;
  state.assembly.completing = false;
  state.workbenchAnim = null;
  state.powered = false;
  setPoweredVisuals(false);
  for (const id of REMOVABLE) if (parts[id]) setPartAssembled(id);
  tray.visible = false;
  if (trayLabel) { trayLabel.visible = false; trayLabelEl.style.display = 'none'; }
  animations.length = 0;
  state.disassembly.progress = 0;
  state.disassembly.active = false;
  setVisible(step.obj, false);
  setVisible(result.obj, false);
  setVisible(quiz.obj, false);
  setVisible(menu.obj, true);
  state.selectedId = null;
  state.hoveredId = null;
  refreshGlow();
  renderMenu();
}

/* ------------------------------------------------------------------ */
/*  Викторина «найди деталь»                                          */
/* ------------------------------------------------------------------ */
function showQuiz() {
  if (!F.quiz) return;
  state.quiz = { active: true, index: 0, correct: 0, finished: false };
  setVisible(result.obj, false);
  setVisible(quiz.obj, true);
  if (F.workbench) setExplode(1, { silent: true });
  else {
    for (const id of QUIZ_TARGETS) setPartToDisplay(id, true);
    tray.visible = true;
  }
  renderQuiz();
}

function renderQuiz() {
  const total = QUIZ_TARGETS.length;
  if (state.quiz.index >= total) {
    state.quiz.finished = true;
    const perfect = state.quiz.correct === total;
    quiz.el.innerHTML = `<div class="panel-kicker">${esc(T.quiz.finishedKicker)}</div>
      <h2>${esc(fill(T.quiz.finishedTitle, { score: state.quiz.correct, total }))}</h2>
      <p>${esc(fill(T.quiz.finishedText, { score: state.quiz.correct, tail: perfect ? T.quiz.tailGreat : T.quiz.tailGood }))}</p>
      <div class="button-row">
        <button class="btn btn-primary" data-action="quiz-again">${esc(T.quiz.again)}</button>
        <button class="btn" data-action="quiz-close">${esc(T.quiz.close)}</button>
      </div>`;
    if (F.persistence) {
      try {
        if (!state.bestQuiz || state.quiz.correct > state.bestQuiz) {
          state.bestQuiz = state.quiz.correct;
          safeSet('vpk_quiz_best', String(state.quiz.correct));
        }
      } catch (e) {}
    }
    return;
  }
  const target = QUIZ_TARGETS[state.quiz.index];
  quiz.el.innerHTML = `<div class="panel-kicker">${esc(fill(T.quiz.kicker, { i: state.quiz.index + 1, n: total }))}</div>
    <h2>${esc(fill(T.quiz.prompt, { name: P(target).title }))}</h2>
    <p>${esc(T.quiz.hint)}</p>
    <div class="quiz-progress">${esc(fill(T.quiz.correct, { score: state.quiz.correct }))}</div>`;
}

function answerQuizPart(id) {
  if (!state.quiz.active || state.quiz.index >= QUIZ_TARGETS.length) return;
  const target = QUIZ_TARGETS[state.quiz.index];
  if (id === target) {
    state.quiz.correct++;
    sfx('success');
    vibrate(10);
    showToast(T.toast.quizCorrect, 'success');
    state.quiz.index++;
    renderQuiz();
  } else {
    sfx('error');
    vibrate(20);
    showToast(fill(T.toast.quizWrong, { name: P(id).title, need: P(target).title }), 'error');
  }
}

function closeQuiz() {
  state.quiz.active = false;
  setVisible(quiz.obj, false);
  if (F.workbench) setExplode(0, { silent: true });
  else {
    for (const id of QUIZ_TARGETS) setPartAssembled(id);
    tray.visible = false;
  }
  state.selectedId = null;
  setVisible(result.obj, true);
  renderResult();
}

/* ------------------------------------------------------------------ */
/*  Power-on / POST (v2.4+)                                           */
/* ------------------------------------------------------------------ */
function setPoweredVisuals(on) {
  if (strip && strip.material) {
    strip.material.color.setHex(on ? 0x4ade80 : 0x2dd4bf);
    if (strip.material.emissive) {
      strip.material.emissive.setHex(on ? 0x1a7f37 : 0x0f7a70);
      strip.material.emissiveIntensity = on ? 2.2 : 1.3;
    }
  }
}

function powerOn() {
  if (!F.powerOn || !state.assembly.completed || state.powered) return;
  state.powered = true;
  setPoweredVisuals(true);
  if (monitor) monitor.draw(T.power.biosLines, 'BIOS / POST');
  sfx('post');
  vibrate([20, 30, 20]);
  renderResult();
}

/* ------------------------------------------------------------------ */
/*  Обучение и справка                                                */
/* ------------------------------------------------------------------ */
function onboardingSteps() { return T.onboarding.steps; }

function showOnboarding(index = 0) {
  if (!F.spatialUI) return;
  setVisible(menu.obj, false);
  setVisible(info.obj, false);
  state.onboarding.active = true;
  state.onboarding.index = index;
  const steps = onboardingSteps();
  const s = steps[index];
  onboarding.el.innerHTML = `
    <div class="panel-kicker">${esc(fill(T.onboarding.kicker, { i: index + 1, n: steps.length }))}</div>
    <h2>${esc(s.title)}</h2>
    <p>${esc(s.text)}</p>
    <div class="onboarding-dots">${steps.map((_, i) => `<span class="${i === index ? 'on' : ''}"></span>`).join('')}</div>
    <div class="button-row">
      <button class="btn btn-primary" data-action="onboarding-next">${esc(index + 1 === steps.length ? T.onboarding.start : T.onboarding.next)}</button>
      <button class="btn btn-small" data-action="onboarding-skip">${esc(T.onboarding.skip)}</button>
    </div>`;
  setVisible(onboarding.obj, true);
}

function endOnboarding() {
  state.onboarding.active = false;
  setVisible(onboarding.obj, false);
  safeSet('vpk2_onboarding_seen', '1');
  if (state.started) {
    setVisible(menu.obj, true);
    renderMenu();
  }
}

function showHelp() {
  help.el.innerHTML = `<div class="panel-kicker">${esc(T.help.kicker)}</div><h2>${esc(T.help.heading)}</h2>
    <ul class="facts">${T.help.lines.map((l) => `<li>${l}</li>`).join('')}</ul>
    <div class="button-row"><button class="btn btn-primary" data-action="close-help">${esc(T.help.close)}</button></div>`;
  setVisible(help.obj, true);
  state.helpOpen = true;
}

/* ------------------------------------------------------------------ */
/*  Запуск                                                            */
/* ------------------------------------------------------------------ */
function startExperience(opts = {}) {
  if (state.started) return;
  state.started = true;
  const startScreen = document.getElementById('start-screen');
  if (startScreen) startScreen.classList.add('is-hidden');
  const langScreen = document.getElementById('lang-screen');
  if (langScreen) langScreen.hidden = true;
  setVisible(menu.obj, true);
  renderMenu();
  sfx('start');
  if (F.spatialUI && !opts.skipOnboarding) {
    let seen = false;
    try { seen = localStorage.getItem('vpk2_onboarding_seen') === '1'; } catch (e) {}
    if (!seen) showOnboarding(0);
  }
}

function closeAllOverlays() {
  if (state.inspect) endInspect();
  if (state.onboarding.active) endOnboarding();
  setVisible(help.obj, false);
  if (state.quiz.active) closeQuiz();
}

/* ------------------------------------------------------------------ */
/*  Ввод: указатель, выбор, grab & drop                               */
/* ------------------------------------------------------------------ */
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
let downInfo = null;
let inspectDrag = null;
let animations = [];
let asmTimer = null;

function updatePointer(e) {
  const rect = canvas.getBoundingClientRect();
  pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
}
function pickPartId() {
  const hits = raycaster.intersectObjects(hitboxes, false);
  for (const hit of hits) {
    const id = hit.object.userData.partId;
    if (id && parts[id]) return id;
  }
  return null;
}

function startGrab(e, id) {
  const part = parts[id];
  const planeDir = camera.getWorldDirection(new THREE.Vector3());
  let planePoint = part.getWorldPosition(new THREE.Vector3());
  if (state.assembly.active) {
    planePoint = part.parent.localToWorld(part.userData.assembled.position.clone());
  }
  state.grab = {
    id, active: false, startX: e.clientX, startY: e.clientY, startTime: performance.now(),
    plane: new THREE.Plane().setFromNormalAndCoplanarPoint(planeDir, planePoint)
  };
  controls.enabled = false;
  try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
}

function resetPartToDisplay(id) {
  const part = parts[id];
  if (!part) return;
  const d = F.workbench ? part.userData.table : part.userData.tray;
  if (d) {
    part.position.copy(d.position);
    part.quaternion.copy(d.quaternion);
    part.userData.onTable = true;
  } else {
    setPartAssembled(id);
  }
}

function finishGrab(g) {
  const part = parts[g.id];
  if (!part) return;
  if (state.assembly.active) {
    const order = getOrder();
    const needed = order[state.assembly.index];
    if (g.id === needed) {
      const dist = part.position.distanceTo(part.userData.assembled.position);
      if (dist < 0.55) {
        state.assembly.completing = true;
        installAssemblyPart(g.id, false, () => {
          if (!state.assembly.active) return;
          state.assembly.completing = false;
          state.assembly.index++;
          if (state.assembly.index >= order.length) finishAssembly();
          else {
            sfx('success'); vibrate(15);
            showToast(fill(T.toast.installed, { name: P(g.id).title }), 'success');
            renderStepPanel(); refreshGlow();
          }
        });
        return;
      }
      resetPartToDisplay(g.id);
      showToast(T.toast.droppedCloser || T.toast.droppedWrong, 'error');
      return;
    }
    resetPartToDisplay(g.id);
    onAssemblyPartClick(g.id);
    return;
  }
  resetPartToDisplay(g.id);
}

function onPointerMove(e) {
  if (!state.started) return;
  if (state.inspect) {
    if (inspectDrag) {
      const dx = e.clientX - inspectDrag.x;
      const dy = e.clientY - inspectDrag.y;
      inspectDrag.x = e.clientX;
      inspectDrag.y = e.clientY;
      const part = parts[state.inspect.id];
      const qy = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), dx * 0.009);
      const qx = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), dy * 0.009);
      part.quaternion.premultiply(qy);
      part.quaternion.premultiply(qx);
      if (Math.abs(dx) + Math.abs(dy) > 6) sfx('rotate');
    }
    return;
  }
  if (state.grab) {
    const g = state.grab;
    const dx = e.clientX - g.startX;
    const dy = e.clientY - g.startY;
    if (!g.active && dx * dx + dy * dy > 16) {
      g.active = true;
      sfx('grab');
      showToast(T.toast.grabbed, 'info', 1800);
    }
    if (g.active) {
      updatePointer(e);
      const hit = new THREE.Vector3();
      if (raycaster.ray.intersectPlane(g.plane, hit)) {
        const part = parts[g.id];
        part.position.copy(part.parent.worldToLocal(hit.clone()));
      }
      return;
    }
  }
  if (!F.selection || !state.started || state.quiz.active) return;
  updatePointer(e);
  const id = pickPartId();
  if (id !== state.hoveredId) {
    state.hoveredId = id;
    canvas.style.cursor = id ? 'pointer' : 'grab';
    refreshGlow();
  }
}

function onPointerDown(e) {
  if (!state.started) return;
  downInfo = { x: e.clientX, y: e.clientY, t: performance.now() };
  if (state.inspect) {
    inspectDrag = { x: e.clientX, y: e.clientY };
    try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
    e.preventDefault();
    return;
  }
  if (state.quiz.active) return;
  if (F.grabDrop && !state.assembly.completing) {
    updatePointer(e);
    const id = pickPartId();
    if (id && parts[id] && parts[id].userData.onTable) {
      startGrab(e, id);
      e.preventDefault();
    }
  }
}

function onPointerUp(e) {
  if (state.inspect) {
    inspectDrag = null;
    downInfo = null;
    try { canvas.releasePointerCapture(e.pointerId); } catch (err) {}
    return;
  }
  if (state.grab) {
    const g = state.grab;
    state.grab = null;
    controls.enabled = true;
    try { canvas.releasePointerCapture(e.pointerId); } catch (err) {}
    if (g.active) finishGrab(g);
    else { downInfo = null; handleCanvasClick(e); }
    return;
  }
  if (!downInfo) return;
  const dx = e.clientX - downInfo.x;
  const dy = e.clientY - downInfo.y;
  const dt = performance.now() - downInfo.t;
  downInfo = null;
  if (dx * dx + dy * dy <= 36 && dt < 700) handleCanvasClick(e);
}

function handleCanvasClick(e) {
  if (!state.started) return;
  if (state.onboarding.active) return;
  updatePointer(e);
  const id = pickPartId();
  if (state.quiz.active) {
    if (id) answerQuizPart(id);
    return;
  }
  if (!id) {
    if (F.selection && !state.assembly.active) clearSelection();
    return;
  }
  if (state.assembly.active) { onAssemblyPartClick(id); return; }
  if (F.selection) selectPart(id);
}

function onPointerLeave() {
  if (state.inspect || state.grab) return;
  if (state.hoveredId !== null) {
    state.hoveredId = null;
    canvas.style.cursor = 'grab';
    refreshGlow();
  }
}

canvas.addEventListener('pointermove', onPointerMove);
canvas.addEventListener('pointerdown', onPointerDown, true);
canvas.addEventListener('pointerup', onPointerUp);
canvas.addEventListener('pointercancel', () => { downInfo = null; inspectDrag = null; state.grab = null; controls.enabled = true; });
canvas.addEventListener('pointerleave', onPointerLeave);

/* ------------------------------------------------------------------ */
/*  Кнопки панелей                                                    */
/* ------------------------------------------------------------------ */
menu.el.addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-action]');
  if (!btn) return;
  const action = btn.dataset.action;
  if (action === 'inspect') { if (state.selectedId) startInspect(state.selectedId); }
  else if (action === 'assembly') startAssembly();
  else if (action === 'onboarding') showOnboarding(0);
  else if (action === 'help') showHelp();
  else if (action === 'reset') resetView();
  else if (action === 'explode-on') animateDisassembly(1);
  else if (action === 'explode-off') animateDisassembly(0);
  else if (action === 'lang') switchLanguage();
  else if (action === 'airflow') { state.airflow = !state.airflow; if (flow) flow.airflowGroup.visible = state.airflow; renderMenu(); }
  else if (action === 'dataflow') { state.dataflow = !state.dataflow; if (flow) flow.dataflowGroup.visible = state.dataflow; renderMenu(); }
  else if (action === 'subsystem') {
    state.subsystem = state.subsystem === btn.dataset.id ? null : btn.dataset.id;
    refreshGlow(); renderMenu();
  }
  sfx('click');
});
menu.el.addEventListener('input', (e) => {
  if (e.target && e.target.id === 'explode-range') {
    state.workbenchAnim = null;
    const v = Number(e.target.value) / 100;
    setExplode(v, { silent: true });
    const label = $('#explode-value', menu.el);
    if (label) label.textContent = Math.round(v * 100) + '%';
  }
});

info.el.addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-action]');
  if (!btn) return;
  const action = btn.dataset.action;
  if (action === 'inspect' && state.selectedId) startInspect(state.selectedId);
  else if (action === 'end-inspect') endInspect();
  else if (action === 'close-info') clearSelection();
  sfx('click');
});

step.el.addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-action]');
  if (!btn) return;
  const action = btn.dataset.action;
  if (action === 'hint' && state.assembly.active) {
    state.assembly.hints++;
    const id = getOrder()[state.assembly.index];
    if (id) {
      showToast(fill(T.toast.hint, { text: P(id).hint }), 'info', 3200);
      refreshGlow();
      renderStepPanel();
    }
  } else if (action === 'cancel-assembly') exitAssembly();
  sfx('click');
});

result.el.addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-action]');
  if (!btn) return;
  const action = btn.dataset.action;
  if (action === 'repeat-assembly') startAssembly();
  else if (action === 'free-mode') exitAssembly();
  else if (action === 'start-quiz') showQuiz();
  else if (action === 'power') powerOn();
  sfx('click');
});

quiz.el.addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-action]');
  if (!btn) return;
  const action = btn.dataset.action;
  if (action === 'quiz-again') { state.quiz = { active: true, index: 0, correct: 0, finished: false }; renderQuiz(); }
  else if (action === 'quiz-close') closeQuiz();
});

onboarding.el.addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-action]');
  if (!btn) return;
  const action = btn.dataset.action;
  if (action === 'onboarding-next') {
    const steps = onboardingSteps();
    if (state.onboarding.index + 1 >= steps.length) endOnboarding();
    else showOnboarding(state.onboarding.index + 1);
  } else if (action === 'onboarding-skip') endOnboarding();
  sfx('click');
});

help.el.addEventListener('click', (e) => {
  if (e.target.closest('button[data-action="close-help"]')) {
    setVisible(help.obj, false);
    state.helpOpen = false;
    sfx('click');
  }
});

window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if (state.inspect) endInspect();
    else if (state.onboarding.active) endOnboarding();
    else if (state.quiz.active) closeQuiz();
    else if (help.obj.visible || state.helpOpen) { setVisible(help.obj, false); state.helpOpen = false; }
    else if (state.assembly.active) exitAssembly();
  } else if (e.key === 'r' || e.key === 'R' || e.key === 'к' || e.key === 'К') {
    resetView();
  } else if (e.key === 'h' || e.key === 'H' || e.key === 'р' || e.key === 'Р') {
    showHelp();
  }
});

/* ------------------------------------------------------------------ */
/*  Мобильный AR: размещение модели и выбор детали по центру          */
/* ------------------------------------------------------------------ */
function endARSession() {
  try {
    const s = renderer.xr.getSession();
    if (s) s.end();
  } catch (e) {}
}

function arPlaceModel() {
  if (!state.arMode) return;
  if (state.arPlaced) {
    state.arPlaced = false;
    pcRoot.visible = false;
    if (arReticle) arReticle.visible = !!state.arHasHit;
    arUI.notify(T.ar.hint);
    return;
  }
  if (!state.arHasHit || !state.arHitPoint) {
    arUI.notify(T.ar.noSurface);
    return;
  }
  pcRoot.position.copy(state.arHitPoint);
  pcRoot.rotation.set(0, state.arHitYaw, 0);
  pcRoot.scale.setScalar(0.25);
  pcRoot.visible = true;
  state.arPlaced = true;
  if (arReticle) arReticle.visible = false;
  arUI.notify(T.ar.placed, 1800);
  sfx('drop');
}

function arSelectByCenter() {
  if (!state.arMode || !state.arPlaced) {
    if (arUI) arUI.notify(T.ar.hint);
    return;
  }
  if (state.onboarding.active || state.helpOpen) return;
  const xrCam = renderer.xr.getCamera();
  xrCam.updateMatrixWorld(true);
  const origin = new THREE.Vector3();
  const q = new THREE.Quaternion();
  xrCam.getWorldPosition(origin);
  xrCam.getWorldQuaternion(q);
  const dir = new THREE.Vector3(0, 0, -1).applyQuaternion(q);
  const ray = new THREE.Raycaster(origin, dir);
  const hits = ray.intersectObjects(hitboxes, false);
  if (!hits.length) {
    arUI.notify(T.ar.hint);
    return;
  }
  const id = hits[0].object.userData.partId;
  if (state.quiz.active) answerQuizPart(id);
  else if (state.assembly.active) onAssemblyPartClick(id);
  else selectPart(id);
}

/* ------------------------------------------------------------------ */
/*  WebXR                                                             */
/* ------------------------------------------------------------------ */
const xrControllers = [];
if (F.xr) {
  renderer.xr.enabled = true;
  if (navigator.xr) {
    navigator.xr.isSessionSupported('immersive-vr').then((supported) => {
      state.xrAvailable = supported;
      if (supported && !isMobileDevice) {
        try {
          const btn = VRButton.createButton(renderer, { optionalFeatures: ['local-floor', 'bounded-floor'] });
          document.body.appendChild(btn);
        } catch (e) {}
      }
      renderMenu();
    }).catch(() => { state.xrAvailable = false; renderMenu(); });

    if (F.ar) {
      navigator.xr.isSessionSupported('immersive-ar').then((supported) => {
        state.arAvailable = supported;
        if (!supported) return;
        try {
          const root = document.getElementById('ar-overlay');
          const arBtn = ARButton.createButton(renderer, {
            requiredFeatures: ['hit-test'],
            optionalFeatures: ['local-floor', 'dom-overlay'],
            domOverlay: { root }
          });
          arBtn.style.zIndex = '1001';
          document.body.appendChild(arBtn);
        } catch (e) {
          state.arAvailable = false;
        }
      }).catch(() => { state.arAvailable = false; });
    }
  } else {
    state.xrAvailable = false;
  }

  const xrRay = new THREE.Raycaster();
  for (let i = 0; i < 2; i++) {
    const controller = renderer.xr.getController(i);
    controller.visible = false;
    scene.add(controller);
    const geom = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0, -2.5)]);
    const line = new THREE.Line(geom, new THREE.LineBasicMaterial({ color: 0x2dd4bf, transparent: true, opacity: 0.8 }));
    line.visible = false;
    controller.add(line);
    controller.userData.rayLine = line;
    controller.addEventListener('selectstart', () => {
      if (state.arMode) return;
      const origin = new THREE.Vector3().setFromMatrixPosition(controller.matrixWorld);
      const direction = new THREE.Vector3(0, 0, -1).transformDirection(controller.matrixWorld);
      xrRay.set(origin, direction);
      if (xrUI && xrUI.mesh.visible) {
        xrUI.mesh.updateMatrixWorld();
        const uiHits = xrRay.intersectObject(xrUI.mesh, false);
        if (uiHits.length) {
          if (xrUI.handleUV(uiHits[0].uv)) sfx('click');
          return;
        }
      }
      if (state.onboarding.active || state.helpOpen) return;
      const hits = xrRay.intersectObjects(hitboxes, false);
      if (hits.length) {
        const id = hits[0].object.userData.partId;
        if (state.quiz.active) answerQuizPart(id);
        else if (state.assembly.active) onAssemblyPartClick(id);
        else if (F.selection && id) selectPart(id);
        return;
      }
      const markers = xrRay.intersectObjects(teleportMarkers, false);
      if (markers.length) {
        const p = markers[0].object.position;
        rig.position.set(p.x, 0, p.z);
        sfx('click');
      }
    });
    xrControllers.push(controller);
  }

  renderer.xr.addEventListener('sessionstart', async () => {
    const session = renderer.xr.getSession();
    const isAR = !!(session && ((session.environmentBlendMode && session.environmentBlendMode !== 'opaque') ||
      (session.enabledFeatures && session.enabledFeatures.includes('hit-test'))));
    if (!state.started) startExperience({ skipOnboarding: true });
    controls.enabled = false;
    if (isAR) {
      state.arMode = true;
      state.arSession = session;
      state.arPlaced = false;
      state.arHasHit = false;
      state.arHitPoint = null;
      state.arHitSource = null;
      for (const c of xrControllers) { c.visible = false; c.userData.rayLine.visible = false; }
      for (const m of teleportMarkers) m.visible = false;
      for (const obj of [menu.obj, info.obj, help.obj, onboarding.obj, step.obj, result.obj, quiz.obj]) setVisible(obj, false);
      if (xrUI) xrUI.setVisible(false);
      if (billboard) billboard.mesh.visible = false;
      if (room) for (const o of Object.values(room)) o.visible = false;
      scene.background = null;
      scene.fog = null;
      renderer.setClearColor(0x000000, 0);
      pcRoot.visible = false;
      if (arReticle) arReticle.visible = false;
      if (arUI) arUI.show();
      try {
        const viewerSpace = await session.requestReferenceSpace('viewer');
        state.arHitSource = await session.requestHitTestSource({ space: viewerSpace });
      } catch (e) {
        state.arHitSource = null;
      }
      return;
    }
    for (const c of xrControllers) { c.visible = true; c.userData.rayLine.visible = true; }
    for (const m of teleportMarkers) m.visible = true;
    for (const obj of [menu.obj, info.obj, help.obj, onboarding.obj, step.obj, result.obj, quiz.obj]) setVisible(obj, false);
    if (xrUI) { xrUI.setVisible(true); xrUI.refresh(true); }
  });

  renderer.xr.addEventListener('sessionend', () => {
    const wasAR = state.arMode;
    controls.enabled = true;
    rig.position.set(0, 0, 0);
    for (const c of xrControllers) { c.visible = false; c.userData.rayLine.visible = false; }
    for (const m of teleportMarkers) m.visible = false;
    if (xrUI) xrUI.setVisible(false);
    if (wasAR) {
      state.arMode = false;
      state.arPlaced = false;
      state.arHasHit = false;
      state.arHitPoint = null;
      state.arHitSource = null;
      state.arSession = null;
      if (arReticle) arReticle.visible = false;
      if (arUI) arUI.hide();
      if (room) for (const o of Object.values(room)) o.visible = true;
      scene.background = arOrig.background;
      scene.fog = arOrig.fog;
      renderer.setClearColor(arOrig.clearColor, arOrig.clearAlpha);
      pcRoot.position.copy(arOrig.position);
      pcRoot.rotation.copy(arOrig.rotation);
      pcRoot.scale.copy(arOrig.scale);
      pcRoot.visible = true;
      if (billboard) billboard.mesh.visible = arOrig.billboardVisible;
    }
    if (state.started) {
      if (state.onboarding.active) showOnboarding(state.onboarding.index);
      else if (state.quiz.active) { setVisible(quiz.obj, true); renderQuiz(); }
      else if (state.assembly.active) { setVisible(step.obj, true); renderStepPanel(); }
      else if (state.assembly.completed && state.lastResult) { setVisible(result.obj, true); renderResult(); }
      else {
        setVisible(menu.obj, true);
        renderMenu();
        if (state.selectedId) { renderInfo(state.selectedId); setVisible(info.obj, true); }
        if (state.helpOpen) showHelp();
      }
    }
  });
}

/* ------------------------------------------------------------------ */
/*  Анимация и кадровый цикл                                          */
/* ------------------------------------------------------------------ */
let lastFrame = performance.now();
function updateAnimations(now) {
  for (let i = animations.length - 1; i >= 0; i--) {
    const a = animations[i];
    let t = (now - a.start) / a.duration;
    t = Math.max(0, Math.min(1, t));
    const e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
    a.part.position.lerpVectors(a.fromPos, a.toPos, e);
    a.part.position.y += Math.sin(Math.PI * e) * 0.12;
    a.part.quaternion.slerpQuaternions(a.fromQuat, a.toQuat, e);
    if (t >= 1) {
      animations.splice(i, 1);
      a.part.position.copy(a.toPos);
      a.part.quaternion.copy(a.toQuat);
      if (a.onDone) a.onDone();
    }
  }
}

function animate(now, frame) {
  const t = typeof now === 'number' ? now : performance.now();
  if (stats) stats.begin();
  const dt = Math.min(0.05, (t - lastFrame) / 1000);
  lastFrame = t;
  if (animations.length) updateAnimations(t);
  if (state.workbenchAnim) updateWorkbenchAnim(t);
  if (focusAnim) {
    const k = clamp01((t - focusAnim.start) / focusAnim.duration);
    const e = 1 - Math.pow(1 - k, 3);
    controls.target.lerpVectors(focusAnim.from, focusAnim.to, e);
    if (k >= 1) focusAnim = null;
  }
  if (state.powered) {
    const cooler = parts.cooler;
    if (cooler && cooler.userData.fanSpin) cooler.userData.fanSpin.rotation.z -= dt * 16;
    if (parts.gpu && parts.gpu.userData.fanSpins) {
      for (const f of parts.gpu.userData.fanSpins) f.rotateY(dt * 11);
    }
  }
  if (flow) {
    for (let i = 0; i < flow.particles.length; i++) {
      const p = flow.particles[i];
      if (!p.group.visible) continue;
      const u = ((t * 0.00022) + i * 0.17) % 1;
      p.mesh.position.copy(p.curve.getPointAt(u));
    }
  }
  if (state.arMode) {
    if (state.arHitSource && frame) {
      try {
        const refSpace = renderer.xr.getReferenceSpace();
        const results = refSpace ? frame.getHitTestResults(state.arHitSource) : [];
        if (results.length) {
          const pose = results[0].getPose(refSpace);
          if (pose) {
            const hitPoint = new THREE.Vector3().setFromMatrixPosition(new THREE.Matrix4().fromArray(pose.transform.matrix));
            state.arHitPoint = hitPoint;
            state.arHasHit = true;
            if (arReticle) {
              arReticle.position.copy(hitPoint);
              arReticle.visible = !state.arPlaced;
            }
            const camPos = new THREE.Vector3();
            renderer.xr.getCamera().getWorldPosition(camPos);
            state.arHitYaw = Math.atan2(camPos.x - hitPoint.x, camPos.z - hitPoint.z);
          }
        } else {
          state.arHasHit = false;
          state.arHitPoint = null;
          if (arReticle) arReticle.visible = false;
        }
      } catch (e) {
        state.arHasHit = false;
        if (arReticle) arReticle.visible = false;
      }
    }
    if (arUI) arUI.refresh();
  }
  const xrPreviewMode = !!xrUI && params.get('xrpreview') === '1' && !renderer.xr.isPresenting;
  if (xrPreviewMode) {
    for (const obj of [menu.obj, info.obj, help.obj, onboarding.obj, step.obj, result.obj, quiz.obj]) setVisible(obj, false);
  }
  if (controls.enabled) controls.update();
  if (F.spatialUI) {
    const hideLabels = !!state.inspect || state.onboarding.active ||
      info.obj.visible || help.obj.visible || result.obj.visible || quiz.obj.visible || xrPreviewMode || state.arMode;
    const workbenchActive = !!F.workbench &&
      (state.disassembly.progress > 0.05 || state.assembly.active);
    if (F.workbench) menu.obj.position.x = workbenchActive ? -5.15 : -2.68;
    for (const obj of Object.values(partLabels)) obj.visible = !hideLabels && !workbenchActive;
    for (const [id, obj] of Object.entries(slotLabels)) {
      // Слот (зелёная область, рамка и подпись) виден, только пока деталь лежит на столе.
      const onTable = !!(parts[id] && parts[id].userData.onTable);
      obj.visible = !hideLabels && workbenchActive && onTable;
      if (slots[id]) slots[id].visible = workbenchActive && onTable;
    }
  }
  if (xrUI && xrUI.mesh.visible) {
    const preview = params.get('xrpreview') === '1' && !renderer.xr.isPresenting;
    if (renderer.xr.isPresenting || preview) {
      const xrCam = renderer.xr.isPresenting ? renderer.xr.getCamera() : camera;
      xrCam.updateMatrixWorld(true);
      const pos = new THREE.Vector3();
      const quat = new THREE.Quaternion();
      xrCam.getWorldPosition(pos);
      xrCam.getWorldQuaternion(quat);
      const dir = new THREE.Vector3(0, 0, -1).applyQuaternion(quat);
      const right = new THREE.Vector3(1, 0, 0).applyQuaternion(quat);
      const up = new THREE.Vector3(0, 1, 0).applyQuaternion(quat);
      const dist = renderer.xr.isPresenting ? 1.22 : 2.45;
      const left = renderer.xr.isPresenting ? 0.57 : 0.95;
      const down = renderer.xr.isPresenting ? 0.18 : 0.22;
      xrUI.mesh.position.copy(pos)
        .addScaledVector(dir, dist)
        .addScaledVector(right, -left)
        .addScaledVector(up, -down);
      xrUI.mesh.quaternion.copy(quat);
    }
    xrUI.refresh();
  }
  if (!state.arMode) labelRenderer.render(scene, camera);
  renderer.render(scene, camera);
  if (stats) stats.end();
}
renderer.setAnimationLoop(animate);

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  labelRenderer.setSize(window.innerWidth, window.innerHeight);
});

/* ------------------------------------------------------------------ */
/*  Стартовый экран, язык, демо-режим                                 */
/* ------------------------------------------------------------------ */
renderStartScreen();
document.getElementById('lang-ru').addEventListener('click', () => chooseLanguage('ru'));
document.getElementById('lang-en').addEventListener('click', () => chooseLanguage('en'));

const demo = params.get('demo');
const hasSavedLang = (savedLang === 'ru' || savedLang === 'en');
if (demo === 'langscreen') {
  showLanguageScreen();
} else if (hasSavedLang || forcedLang || (demo && demo !== 'langscreen')) {
  document.getElementById('start-screen').classList.remove('is-hidden');
  document.getElementById('lang-screen').hidden = true;
  applyLanguage();
} else {
  showLanguageScreen();
}

function applyDemo(name) {
  const part = params.get('part') || 'cpu';
  if (name === 'scene' || name === 'start') return;
  if (name === 'selected') { selectPart(part); return; }
  if (name === 'inspect') { selectPart(part); startInspect(part); return; }
  if (name === 'disassembly') { setExplode(0.86, { silent: true }); return; }
  if (name === 'onboarding') { if (F.spatialUI) showOnboarding(0); return; }
  if (name === 'help') { showHelp(); return; }
  if (name === 'flow') {
    state.airflow = true; state.dataflow = true;
    if (flow) { flow.airflowGroup.visible = true; flow.dataflowGroup.visible = true; }
    renderMenu();
    return;
  }
  if (name === 'assembly') {
    if (!F.assembly) return;
    startAssembly();
    const done = Math.max(0, Math.min(getOrder().length - 1, Number(params.get('done') || 0)));
    for (let i = 0; i < done; i++) {
      const id = getOrder()[i];
      installAssemblyPart(id, true);
      state.assembly.index = i + 1;
    }
    renderStepPanel(); refreshGlow();
    return;
  }
  if (name === 'result' || name === 'quiz' || name === 'power') {
    if (!F.assembly) return;
    startAssembly();
    for (const id of getOrder()) installAssemblyPart(id, true);
    state.assembly.index = getOrder().length;
    state.assembly.startedAt = performance.now() - 154000;
    finishAssembly();
    if (name === 'quiz' && F.quiz) showQuiz();
    if (name === 'power' && F.powerOn) powerOn();
    return;
  }
  if (name === 'quiz') { showQuiz(); return; }
}

if (demo && demo !== 'langscreen') {
  startExperience({ skipOnboarding: true });
  requestAnimationFrame(() => { applyDemo(demo); refreshGlow(); });
}

window.__VPK__ = {
  version: VERSION.number, features: F, state, start: startExperience,
  select: selectPart, inspect: startInspect, endInspect, explode: setExplode,
  startAssembly, finishAssembly, exitAssembly, showOnboarding, showQuiz,
  powerOn, switchLanguage, chooseLanguage, applyLanguage,
  assemblyClick: onAssemblyPartClick,
  answerQuizPart,
  xrUI, renderer, arUI, arReticle, arPlaceModel, arSelectByCenter, endARSession, pcRoot,
  ui: { menu, info, step, toast, onboarding, help, result, quiz, partLabels, slotLabels, controls, camera, xrUI, arUI },
  parts, scene
};
