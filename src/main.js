import * as THREE from 'three';
import { CSS2DRenderer, CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { VRButton } from 'three/addons/webxr/VRButton.js';
import { VERSION } from './version.js';
import { PARTS, ASSEMBLY_ORDER, QUIZ } from './data.js';
import { createScene } from './scene.js';
import { playSound } from './audio.js';

const F = VERSION.features;
const params = new URLSearchParams(location.search);
const canvas = document.getElementById('scene');

let ctx;
try {
  ctx = createScene(canvas, { detailed: F.detailed });
} catch (err) {
  const fatal = document.getElementById('fatal');
  if (fatal) {
    fatal.hidden = false;
    fatal.textContent = 'Не удалось запустить 3D-сцену. Откройте страницу в браузере с поддержкой WebGL 2. ' + (err && err.message ? err.message : '');
  }
  throw err;
}

const { renderer, scene, camera, rig, controls, parts, hitboxes, tray, teleportMarkers } = ctx;

const labelRenderer = new CSS2DRenderer();
labelRenderer.setSize(window.innerWidth, window.innerHeight);
labelRenderer.domElement.className = 'label-layer';
labelRenderer.domElement.style.position = 'absolute';
labelRenderer.domElement.style.top = '0';
labelRenderer.domElement.style.left = '0';
labelRenderer.domElement.style.pointerEvents = 'none';
labelRenderer.domElement.style.zIndex = '2';
document.getElementById('app').appendChild(labelRenderer.domElement);

const state = {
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
  bestQuiz: null
};

const animations = [];
let asmTimer = null;
let toastTimer = null;
let hoverRaf = null;
let inspectDrag = null;

if (F.persistence) {
  try {
    const t = localStorage.getItem('vpk_best_time');
    if (t) state.bestTime = Number(t);
    const q = localStorage.getItem('vpk_quiz_best');
    if (q) state.bestQuiz = Number(q);
  } catch (e) {}
}

/* ------------------------------------------------------------------ */
/*  Вспомогательные функции                                           */
/* ------------------------------------------------------------------ */
const $ = (sel, root = document) => root.querySelector(sel);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmtTime = (ms) => {
  const s = Math.max(0, Math.floor(ms / 1000));
  return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
};
const clamp01 = (v) => Math.max(0, Math.min(1, v));

function sfx(name) {
  if (F.audio) playSound(name);
}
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
/*  Пространственные панели (CSS2D)                                   */
/* ------------------------------------------------------------------ */
const menu = addPanel('menu-panel', -2.55, 2.55, 0.45);
const info = addPanel('info-panel', 2.55, 2.0, 0.55);
const step = addPanel('step-panel', -2.55, 2.55, 0.45);
const toast = addPanel('toast-bubble', 0, 3.2, 0.8);
const onboarding = addPanel('onboarding-panel', 0, 3.15, 0.8);
const help = addPanel('help-panel', 0, 2.7, 0.8);
const result = addPanel('result-panel', 0, 2.9, 0.8);
const quiz = addPanel('quiz-panel', 0, 2.9, 1.0);

// подпись лотка (только в режиме сборки)
const trayLabelEl = document.createElement('div');
trayLabelEl.className = 'tray-label';
trayLabelEl.textContent = 'Лоток деталей';
const trayLabel = new CSS2DObject(trayLabelEl);
trayLabel.position.set(0, 1.08, 1.28);
scene.add(trayLabel);
trayLabel.visible = false;
trayLabelEl.style.display = 'none';

// подписи компонентов (включаются в версии 1.5)
const partLabels = {};
if (F.spatialUI) {
  for (const [id, part] of Object.entries(parts)) {
    if (id === 'board') continue;
    const el = document.createElement('div');
    el.className = 'part-label';
    el.textContent = PARTS[id].label;
    const obj = new CSS2DObject(el);
    obj.position.copy(part.userData.labelOffset);
    part.add(obj);
    partLabels[id] = obj;
  }
}

/* ------------------------------------------------------------------ */
/*  Звук и всплывающие сообщения                                      */
/* ------------------------------------------------------------------ */
function showToast(text, kind = 'info', duration = 2600) {
  toast.el.textContent = text;
  toast.el.className = 'world-panel toast-bubble toast-' + kind;
  setVisible(toast.obj, true);
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => setVisible(toast.obj, false), duration);
}

/* ------------------------------------------------------------------ */
/*  Подсветка (emissive) и подписи                                    */
/* ------------------------------------------------------------------ */
function refreshGlow() {
  const neededId = state.assembly.active ? ASSEMBLY_ORDER[state.assembly.index] : null;
  for (const [id, part] of Object.entries(parts)) {
    const selected = state.selectedId === id;
    const hovered = state.hoveredId === id;
    const needed = neededId === id;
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
    buttons.push(`<button class="btn" data-action="inspect" ${state.selectedId ? '' : 'disabled'}>Осмотреть</button>`);
  }
  if (F.assembly) {
    buttons.push('<button class="btn btn-primary" data-action="assembly">Сборка по шагам</button>');
  }
  if (F.spatialUI) {
    buttons.push('<button class="btn" data-action="onboarding">Обучение</button>');
  }
  buttons.push('<button class="btn" data-action="help">Помощь</button>');
  buttons.push('<button class="btn" data-action="reset">Сбросить камеру</button>');

  let html = `<div class="panel-kicker">ПАНЕЛЬ УПРАВЛЕНИЯ</div><h2>Что исследовать?</h2>`;
  html += `<div class="button-grid">${buttons.join('')}</div>`;
  if (F.disassembly) {
    const pct = Math.round(state.disassembly.progress * 100);
    html += `<div class="range-block">
      <div class="range-label"><span>Разборка</span><b id="explode-value">${pct}%</b></div>
      <input id="explode-range" type="range" min="0" max="100" step="1" value="${pct}" aria-label="Степень разборки модели">
      <div class="range-actions">
        <button class="btn btn-small" data-action="explode-on">Разобрать</button>
        <button class="btn btn-small" data-action="explode-off">Собрать</button>
      </div>
    </div>`;
  }
  if (F.xr) {
    const xrText = state.xrAvailable === null ? 'проверяется…' : (state.xrAvailable ? 'доступен' : 'недоступен в этом браузере');
    html += `<div class="menu-status">WebXR: ${xrText}</div>`;
  }
  html += `<div class="menu-foot">Версия ${VERSION.number}</div>`;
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
  const d = PARTS[id];
  if (!d) return;
  const facts = d.facts.map((f) => `<li>${esc(f)}</li>`).join('');
  let actions = '';
  if (opts.inspectMode) {
    actions = `<div class="info-note">Зажмите и потяните деталь, чтобы вращать её.</div>
      <div class="button-row"><button class="btn btn-primary" data-action="end-inspect">Назад</button></div>`;
  } else {
    if (F.inspect) {
      actions += `<div class="button-row"><button class="btn btn-primary" data-action="inspect">Осмотреть</button></div>`;
    }
    actions += `<div class="button-row"><button class="btn btn-small" data-action="close-info">Закрыть</button></div>`;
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
/*  Осмотр: перенос детали к камере, вращение перетаскиванием          */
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
/*  Разборка                                                           */
/* ------------------------------------------------------------------ */
function setExplode(v, opts = {}) {
  if (state.inspect || state.assembly.active) return;
  state.disassembly.progress = clamp01(v);
  state.disassembly.active = state.disassembly.progress > 0.001;
  for (const [id, part] of Object.entries(parts)) {
    const a = part.userData.assembled;
    part.position.copy(a.position).addScaledVector(part.userData.explodeOffset, state.disassembly.progress);
    part.quaternion.copy(a.quaternion);
  }
  updateExplodeUI();
  if (!opts.silent) sfx('click');
}

/* ------------------------------------------------------------------ */
/*  Сборка по шагам                                                    */
/* ------------------------------------------------------------------ */
function setPartAssembled(id) {
  const part = parts[id];
  const a = part.userData.assembled;
  part.position.copy(a.position);
  part.quaternion.copy(a.quaternion);
}

function setPartToTray(id) {
  const part = parts[id];
  const t = part.userData.tray;
  if (!t) return;
  part.position.copy(t.position);
  part.quaternion.copy(t.quaternion);
}

function tweenPart(id, toPos, toQuat, duration = 420, onDone = null) {
  const part = parts[id];
  const a = {
    part,
    fromPos: part.position.clone(),
    toPos: toPos.clone(),
    fromQuat: part.quaternion.clone(),
    toQuat: toQuat.clone(),
    start: performance.now(),
    duration,
    onDone
  };
  animations.push(a);
}

function installAssemblyPart(id, instant = false, onDone = null) {
  const part = parts[id];
  const a = part.userData.assembled;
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
  state.assembly = {
    active: true, index: 0, mistakes: 0, hints: 0,
    startedAt: performance.now(), completed: false, completing: false
  };
  state.lastResult = null;
  if (state.disassembly.progress > 0) {
    state.disassembly.progress = 0;
    state.disassembly.active = false;
  }
  for (const id of ASSEMBLY_ORDER) setPartToTray(id);
  tray.visible = true;
  trayLabel.visible = true;
  trayLabelEl.style.display = '';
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
  const id = ASSEMBLY_ORDER[state.assembly.index];
  if (!id) return;
  const d = PARTS[id];
  step.el.innerHTML = `
    <div class="panel-kicker">СБОРКА · ШАГ ${state.assembly.index + 1} ИЗ ${ASSEMBLY_ORDER.length}</div>
    <h2>${esc(d.title)}</h2>
    <p>${esc(d.hint)}</p>
    <div class="step-stats">
      <span>Время <b id="asm-time">${fmtTime(performance.now() - state.assembly.startedAt)}</b></span>
      <span>Ошибки <b>${state.assembly.mistakes}</b></span>
      <span>Подсказки <b>${state.assembly.hints}</b></span>
    </div>
    <div class="button-row">
      <button class="btn btn-small" data-action="hint">Подсказка</button>
      <button class="btn btn-small" data-action="cancel-assembly">Выйти</button>
    </div>`;
}

function onAssemblyPartClick(id) {
  if (!state.assembly.active || state.assembly.completing) return;
  const needed = ASSEMBLY_ORDER[state.assembly.index];
  if (!needed) return;
  if (id === needed) {
    state.assembly.completing = true;
    installAssemblyPart(id, false, () => {
      if (!state.assembly.active) return;
      state.assembly.completing = false;
      state.assembly.index++;
      if (state.assembly.index >= ASSEMBLY_ORDER.length) {
        finishAssembly();
      } else {
        sfx('success');
        vibrate(15);
        showToast('Верно! ' + PARTS[id].title + ' установлен.', 'success');
        renderStepPanel();
        refreshGlow();
      }
    });
  } else {
    state.assembly.mistakes++;
    sfx('error');
    vibrate(30);
    showToast('Это ' + PARTS[id].title + '. Сейчас нужен: ' + PARTS[needed].title + '.', 'error');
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
        localStorage.setItem('vpk_best_time', String(Math.round(timeMs)));
      }
    } catch (e) {}
  }
}

function renderResult() {
  const r = state.lastResult;
  if (!r) return;
  let html = `<div class="panel-kicker">СБОРКА ЗАВЕРШЕНА</div>
    <h2>Отлично! Системный блок собран.</h2>
    <div class="result-stats">
      <div><span>Время</span><b>${fmtTime(r.timeMs)}</b></div>
      <div><span>Ошибки</span><b>${r.mistakes}</b></div>
      <div><span>Подсказки</span><b>${r.hints}</b></div>
      <div><span>Оценка</span><b>${r.score}</b></div>
    </div>`;
  if (F.persistence && state.bestTime) {
    html += `<div class="result-best">Лучшее время: ${fmtTime(state.bestTime)}</div>`;
  }
  if (F.quiz) html += `<button class="btn btn-primary" data-action="start-quiz">Мини-тест</button>`;
  html += `<div class="button-row">
    <button class="btn" data-action="repeat-assembly">Повторить</button>
    <button class="btn btn-small" data-action="free-mode">Свободный осмотр</button>
  </div>`;
  result.el.innerHTML = html;
}

function exitAssembly() {
  clearInterval(asmTimer);
  asmTimer = null;
  state.assembly.active = false;
  state.assembly.completed = false;
  state.assembly.completing = false;
  for (const id of ASSEMBLY_ORDER) setPartAssembled(id);
  tray.visible = false;
  trayLabel.visible = false;
  trayLabelEl.style.display = 'none';
  animations.length = 0;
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
/*  Мини-тест                                                          */
/* ------------------------------------------------------------------ */
function showQuiz() {
  if (!F.quiz) return;
  state.quiz = { active: true, index: 0, correct: 0, finished: false };
  setVisible(result.obj, false);
  setVisible(quiz.obj, true);
  renderQuiz();
}

function renderQuiz() {
  const q = QUIZ[state.quiz.index];
  if (!q) {
    state.quiz.finished = true;
    if (F.persistence) {
      try {
        if (!state.bestQuiz || state.quiz.correct > state.bestQuiz) {
          state.bestQuiz = state.quiz.correct;
          localStorage.setItem('vpk_quiz_best', String(state.quiz.correct));
        }
      } catch (e) {}
    }
    quiz.el.innerHTML = `<div class="panel-kicker">МИНИ-ТЕСТ ЗАВЕРШЁН</div>
      <h2>${state.quiz.correct} из ${QUIZ.length}</h2>
      <p>Правильных ответов: ${state.quiz.correct}. ${state.quiz.correct === QUIZ.length ? 'Отлично!' : 'Можно повторить и улучшить результат.'}</p>
      <div class="button-row">
        <button class="btn btn-primary" data-action="quiz-again">Пройти ещё раз</button>
        <button class="btn" data-action="quiz-close">Закрыть</button>
      </div>`;
    return;
  }
  const buttons = q.options.map((opt, i) => `<button class="btn quiz-option" data-action="quiz-answer" data-index="${i}">${esc(opt)}</button>`).join('');
  quiz.el.innerHTML = `<div class="panel-kicker">МИНИ-ТЕСТ · ВОПРОС ${state.quiz.index + 1} ИЗ ${QUIZ.length}</div>
    <h2>${esc(q.q)}</h2>
    <div class="quiz-options">${buttons}</div>
    <div class="quiz-progress">Правильно: ${state.quiz.correct}</div>`;
}

function answerQuiz(i) {
  if (!state.quiz.active) return;
  const q = QUIZ[state.quiz.index];
  if (!q) return;
  const ok = i === q.answer;
  if (ok) state.quiz.correct++;
  sfx(ok ? 'success' : 'error');
  vibrate(ok ? 10 : 25);
  state.quiz.index++;
  renderQuiz();
}

function closeQuiz() {
  state.quiz.active = false;
  setVisible(quiz.obj, false);
  setVisible(result.obj, true);
}

/* ------------------------------------------------------------------ */
/*  Обучение и справка                                                */
/* ------------------------------------------------------------------ */
function onboardingSteps() {
  const steps = [
    { title: 'Добро пожаловать', text: 'Это интерактивная 3D-модель системного блока. Внутри — материнская плата, процессор, память, накопитель, видеокарта и кулер.' },
    { title: 'Вращайте и приближайте', text: 'Зажмите левую кнопку мыши и потяните, чтобы повернуть камеру. Колесо мыши — масштаб. На сенсорном экране: один палец — вращение, два пальца — масштаб.' },
    { title: 'Выбирайте компоненты', text: 'Нажмите на деталь — появится карточка с описанием. Кнопка «Осмотреть» перенесёт деталь к камере; вращайте её перетаскиванием.' },
    { title: 'Разбирайте и собирайте', text: 'Ползунок «Разборка» разносит компоненты в стороны. Режим «Сборка по шагам» предлагает установить пять деталей по порядку.' }
  ];
  if (!F.assembly) {
    steps[3].text = 'Ползунок «Разборка» разносит компоненты в стороны. Кнопка «Собрать» возвращает их на место.';
  }
  return steps;
}

function showOnboarding(index = 0) {
  if (!F.spatialUI) return;
  setVisible(menu.obj, false);
  setVisible(info.obj, false);
  state.onboarding.active = true;
  state.onboarding.index = index;
  const steps = onboardingSteps();
  const s = steps[index];
  onboarding.el.innerHTML = `
    <div class="panel-kicker">ОБУЧЕНИЕ · ${index + 1} ИЗ ${steps.length}</div>
    <h2>${esc(s.title)}</h2>
    <p>${esc(s.text)}</p>
    <div class="onboarding-dots">${steps.map((_, i) => `<span class="${i === index ? 'on' : ''}"></span>`).join('')}</div>
    <div class="button-row">
      <button class="btn btn-primary" data-action="onboarding-next">${index + 1 === steps.length ? 'Начать' : 'Далее'}</button>
      <button class="btn btn-small" data-action="onboarding-skip">Пропустить</button>
    </div>`;
  setVisible(onboarding.obj, true);
}

function endOnboarding() {
  state.onboarding.active = false;
  setVisible(onboarding.obj, false);
  if (state.started) {
    setVisible(menu.obj, true);
    renderMenu();
  }
  try { localStorage.setItem('vpk_onboarding_seen', '1'); } catch (e) {}
}

function showHelp() {
  const lines = [
    '<li><b>Камера:</b> зажать левую кнопку мыши (или один палец) и потянуть; колесо мыши (или два пальца) — масштаб.</li>',
    '<li><b>Выбор:</b> нажать на деталь; в карточке — описание и кнопка «Осмотреть».</li>',
    '<li><b>Осмотр:</b> зажать и потянуть деталь, чтобы вращать; «Назад» возвращает её на место.</li>',
    '<li><b>Разборка:</b> ползунок «Разборка» или кнопки «Разобрать» / «Собрать».</li>'
  ];
  if (F.assembly) lines.push('<li><b>Сборка:</b> нажмите «Сборка по шагам» и выбирайте нужную деталь в лотке. Ошибки и подсказки учитываются.</li>');
  if (F.xr) lines.push('<li><b>WebXR:</b> кнопка «Войти в VR» появляется, если браузер и устройство поддерживают immersive-vr. В шлеме доступны выбор лучом и телепорт по кольцам на полу.</li>');
  lines.push('<li><b>Клавиши:</b> Esc — назад/закрыть, R — сбросить камеру, H — справка.</li>');
  help.el.innerHTML = `<div class="panel-kicker">СПРАВКА</div><h2>Как управлять</h2><ul class="facts">${lines.join('')}</ul>
    <div class="button-row"><button class="btn btn-primary" data-action="close-help">Понятно</button></div>`;
  setVisible(help.obj, true);
}

/* ------------------------------------------------------------------ */
/*  Запуск, переключение режимов                                      */
/* ------------------------------------------------------------------ */
function startExperience(opts = {}) {
  if (state.started) return;
  state.started = true;
  const startScreen = document.getElementById('start-screen');
  if (startScreen) startScreen.classList.add('is-hidden');
  setVisible(menu.obj, true);
  renderMenu();
  sfx('start');
  if (F.spatialUI && !opts.skipOnboarding) {
    let seen = false;
    try { seen = localStorage.getItem('vpk_onboarding_seen') === '1'; } catch (e) {}
    if (!seen) showOnboarding(0);
  }
}

function resetView() {
  if (state.inspect) endInspect();
  controls.reset();
  controls.update();
}

function closeAllOverlays() {
  if (state.inspect) endInspect();
  if (state.onboarding.active) endOnboarding();
  setVisible(help.obj, false);
  if (state.quiz.active) closeQuiz();
}

/* ------------------------------------------------------------------ */
/*  Ввод: указатель, клик, перетаскивание                             */
/* ------------------------------------------------------------------ */
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
let downInfo = null;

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
  }
}

function onPointerUp(e) {
  if (state.inspect) {
    inspectDrag = null;
    downInfo = null;
    try { canvas.releasePointerCapture(e.pointerId); } catch (err) {}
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
  if (!state.started || state.quiz.active) return;
  if (state.onboarding.active) return;
  updatePointer(e);
  const id = pickPartId();
  if (!id) {
    if (F.selection && !state.assembly.active) clearSelection();
    return;
  }
  if (state.assembly.active) {
    onAssemblyPartClick(id);
    return;
  }
  if (F.selection) selectPart(id);
}

function onPointerLeave() {
  if (state.inspect) return;
  if (state.hoveredId !== null) {
    state.hoveredId = null;
    canvas.style.cursor = 'grab';
    refreshGlow();
  }
}

canvas.addEventListener('pointermove', onPointerMove);
canvas.addEventListener('pointerdown', onPointerDown);
canvas.addEventListener('pointerup', onPointerUp);
canvas.addEventListener('pointercancel', () => { downInfo = null; inspectDrag = null; });
canvas.addEventListener('pointerleave', onPointerLeave);

/* ------------------------------------------------------------------ */
/*  Кнопки в панелях                                                   */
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
  else if (action === 'explode-on') setExplode(1);
  else if (action === 'explode-off') setExplode(0);
  sfx('click');
});
menu.el.addEventListener('input', (e) => {
  if (e.target && e.target.id === 'explode-range') {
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
    const id = ASSEMBLY_ORDER[state.assembly.index];
    if (id) {
      showToast('Подсказка: ' + PARTS[id].hint, 'info', 3200);
      refreshGlow();
      renderStepPanel();
    }
  } else if (action === 'cancel-assembly') {
    exitAssembly();
  }
  sfx('click');
});

result.el.addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-action]');
  if (!btn) return;
  const action = btn.dataset.action;
  if (action === 'repeat-assembly') startAssembly();
  else if (action === 'free-mode') exitAssembly();
  else if (action === 'start-quiz') showQuiz();
  sfx('click');
});

quiz.el.addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-action]');
  if (!btn) return;
  const action = btn.dataset.action;
  if (action === 'quiz-answer') answerQuiz(Number(btn.dataset.index));
  else if (action === 'quiz-again') { state.quiz = { active: true, index: 0, correct: 0, finished: false }; renderQuiz(); }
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
  } else if (action === 'onboarding-skip') {
    endOnboarding();
  }
  sfx('click');
});

help.el.addEventListener('click', (e) => {
  if (e.target.closest('button[data-action="close-help"]')) {
    setVisible(help.obj, false);
    sfx('click');
  }
});

/* ------------------------------------------------------------------ */
/*  Клавиатура                                                        */
/* ------------------------------------------------------------------ */
window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if (state.inspect) endInspect();
    else if (state.onboarding.active) endOnboarding();
    else if (state.quiz.active) closeQuiz();
    else if (help.obj.visible) setVisible(help.obj, false);
    else if (state.assembly.active) exitAssembly();
  } else if (e.key === 'r' || e.key === 'R' || e.key === 'к' || e.key === 'К') {
    resetView();
  } else if (e.key === 'h' || e.key === 'H' || e.key === 'р' || e.key === 'Р') {
    showHelp();
  }
});

/* ------------------------------------------------------------------ */
/*  WebXR (версия 1.8+)                                               */
/* ------------------------------------------------------------------ */
const xrControllers = [];
if (F.xr) {
  renderer.xr.enabled = true;
  if (navigator.xr) {
    navigator.xr.isSessionSupported('immersive-vr').then((supported) => {
      state.xrAvailable = supported;
      if (supported) {
        try {
          const btn = VRButton.createButton(renderer, {
            optionalFeatures: ['local-floor', 'bounded-floor']
          });
          document.body.appendChild(btn);
        } catch (e) {}
      }
      renderMenu();
    }).catch(() => {
      state.xrAvailable = false;
      renderMenu();
    });
  } else {
    state.xrAvailable = false;
  }

  const xrRay = new THREE.Raycaster();
  for (let i = 0; i < 2; i++) {
    const controller = renderer.xr.getController(i);
    controller.visible = false;
    scene.add(controller);
    const geom = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0, -2.5)
    ]);
    const line = new THREE.Line(geom, new THREE.LineBasicMaterial({ color: 0x2dd4bf, transparent: true, opacity: 0.8 }));
    line.visible = false;
    controller.add(line);
    controller.userData.rayLine = line;
    controller.addEventListener('selectstart', () => {
      const origin = new THREE.Vector3().setFromMatrixPosition(controller.matrixWorld);
      const direction = new THREE.Vector3(0, 0, -1).transformDirection(controller.matrixWorld);
      xrRay.set(origin, direction);
      const hits = xrRay.intersectObjects(hitboxes, false);
      if (hits.length) {
        const id = hits[0].object.userData.partId;
        if (state.assembly.active) onAssemblyPartClick(id);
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

  renderer.xr.addEventListener('sessionstart', () => {
    controls.enabled = false;
    for (const c of xrControllers) {
      c.visible = true;
      c.userData.rayLine.visible = true;
    }
    for (const m of teleportMarkers) m.visible = true;
    setVisible(menu.obj, false);
    setVisible(info.obj, false);
    setVisible(help.obj, false);
    setVisible(onboarding.obj, false);
    setVisible(step.obj, false);
    setVisible(result.obj, false);
    setVisible(quiz.obj, false);
  });

  renderer.xr.addEventListener('sessionend', () => {
    controls.enabled = true;
    rig.position.set(0, 0, 0);
    for (const c of xrControllers) {
      c.visible = false;
      c.userData.rayLine.visible = false;
    }
    for (const m of teleportMarkers) m.visible = false;
    if (state.started) {
      setVisible(menu.obj, true);
      renderMenu();
    }
  });
}

/* ------------------------------------------------------------------ */
/*  Анимация и кадровый цикл                                          */
/* ------------------------------------------------------------------ */
function updateAnimations(now) {
  for (let i = animations.length - 1; i >= 0; i--) {
    const a = animations[i];
    let t = (now - a.start) / a.duration;
    t = Math.max(0, Math.min(1, t));
    const e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
    a.part.position.lerpVectors(a.fromPos, a.toPos, e);
    a.part.quaternion.slerpQuaternions(a.fromQuat, a.toQuat, e);
    if (t >= 1) {
      animations.splice(i, 1);
      if (a.onDone) a.onDone();
    }
  }
}

function animate(now) {
  const t = typeof now === 'number' ? now : performance.now();
  if (animations.length) updateAnimations(t);
  if (controls.enabled) controls.update();
  // Подписи скрываются, когда поверх сцены открыта карточка или модальная панель.
  if (F.spatialUI) {
    const hideLabels = !!state.inspect || state.onboarding.active ||
      info.obj.visible || help.obj.visible || result.obj.visible || quiz.obj.visible;
    for (const obj of Object.values(partLabels)) obj.visible = !hideLabels;
  }
  labelRenderer.render(scene, camera);
  renderer.render(scene, camera);
}
renderer.setAnimationLoop(animate);

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  labelRenderer.setSize(window.innerWidth, window.innerHeight);
});

/* ------------------------------------------------------------------ */
/*  Стартовый экран, демо-режим для скриншотов                        */
/* ------------------------------------------------------------------ */
document.getElementById('ver-start').textContent = 'Версия ' + VERSION.number + ' · WebXR · Three.js';
document.getElementById('ver-hud').textContent = 'v' + VERSION.number;
document.getElementById('start-btn').addEventListener('click', () => startExperience());

const demo = params.get('demo');

function applyDemo(name) {
  const part = params.get('part') || 'cpu';
  if (name === 'scene') return;
  if (name === 'selected') {
    selectPart(part);
    return;
  }
  if (name === 'inspect') {
    selectPart(part);
    startInspect(part);
    return;
  }
  if (name === 'disassembly') {
    setExplode(0.86, { silent: true });
    return;
  }
  if (name === 'onboarding') {
    if (F.spatialUI) showOnboarding(0);
    return;
  }
  if (name === 'help') {
    showHelp();
    return;
  }
  if (name === 'assembly') {
    if (!F.assembly) return;
    startAssembly();
    const done = Math.max(0, Math.min(4, Number(params.get('done') || 0)));
    for (let i = 0; i < done; i++) {
      const id = ASSEMBLY_ORDER[i];
      installAssemblyPart(id, true);
      state.assembly.index = i + 1;
    }
    renderStepPanel();
    refreshGlow();
    return;
  }
  if (name === 'result' || name === 'quiz') {
    if (!F.assembly) return;
    startAssembly();
    for (const id of ASSEMBLY_ORDER) installAssemblyPart(id, true);
    state.assembly.index = ASSEMBLY_ORDER.length;
    state.assembly.startedAt = performance.now() - 154000;
    finishAssembly();
    if (name === 'quiz' && F.quiz) showQuiz();
    return;
  }
}

if (demo) {
  startExperience({ skipOnboarding: true });
  // Дать сцене один кадр на инициализацию, затем перейти в нужное состояние.
  requestAnimationFrame(() => {
    applyDemo(demo);
    refreshGlow();
  });
}

window.__VPK__ = {
  version: VERSION.number,
  features: F,
  state,
  start: startExperience,
  select: selectPart,
  inspect: startInspect,
  endInspect,
  explode: setExplode,
  startAssembly,
  finishAssembly,
  exitAssembly,
  showOnboarding,
  showQuiz,
  assemblyClick: onAssemblyPartClick,
  parts,
  scene
};
