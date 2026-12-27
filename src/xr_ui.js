// XR-панель: рисуется в CanvasTexture и показывается в шлеме как 3D-плоскость.
// В DOM-режиме не используется; включается только в WebXR-сессии (или ?xrpreview=1).
import * as THREE from 'three';
import { fill } from './i18n.js';
import { QUIZ_TARGETS } from './data.js';

const W = 1024;
const H = 768;

const C = {
  bg: '#06101c',
  card: '#0a1c2c',
  card2: '#0d2634',
  border: '#2a506a',
  teal: '#2dd4bf',
  white: '#ecf9fc',
  muted: '#9ab5c4',
  amber: '#fbbf24',
  green: '#86efac'
};

export function createXRUI({ scene, state, getT, getPart, getOrder, formatTime, version, actions, isHelpVisible }) {
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const c = canvas.getContext('2d');
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;

  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(1.02, 0.765),
    new THREE.MeshBasicMaterial({ map: texture, transparent: true, side: THREE.DoubleSide, depthTest: false, depthWrite: false })
  );
  mesh.visible = false;
  mesh.frustumCulled = false;
  mesh.renderOrder = 999;
  scene.add(mesh);

  let buttons = [];
  let lastSig = '';

  function rr(x, y, w, h, r, fillColor, strokeColor, lineWidth = 2) {
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
    if (fillColor) { c.fillStyle = fillColor; c.fill(); }
    if (strokeColor) { c.strokeStyle = strokeColor; c.lineWidth = lineWidth; c.stroke(); }
  }

  function wrap(text, font, maxWidth) {
    c.font = font;
    const words = String(text).split(/\s+/);
    const lines = [];
    let cur = '';
    for (const w of words) {
      const test = cur ? cur + ' ' + w : w;
      if (c.measureText(test).width <= maxWidth) cur = test;
      else {
        if (cur) lines.push(cur);
        cur = w;
      }
    }
    if (cur) lines.push(cur);
    return lines;
  }

  function paragraph(text, x, y, maxWidth, font = '22px "Segoe UI", Arial', lineHeight = 29, color = C.white) {
    for (const line of wrap(text, font, maxWidth)) {
      c.font = font;
      c.fillStyle = color;
      c.fillText(line, x, y);
      y += lineHeight;
    }
    return y;
  }

  function addButton(label, action, param = null, primary = false) {
    const x = 28, w = 294, h = 54;
    const y = 104 + buttons.length * 64;
    buttons.push({ action, param, x, y, w, h });
    rr(x, y, w, h, 12, primary ? '#125e62' : C.card, primary ? C.teal : C.border, primary ? 3 : 2);
    c.fillStyle = C.white;
    c.font = 'bold 22px "Segoe UI", Arial';
    c.textAlign = 'left';
    c.textBaseline = 'middle';
    c.fillText(label, x + 16, y + h / 2 + 1);
    c.textBaseline = 'top';
  }

  function button(base, action, param = null, primary = false) {
    addButton(base, action, param, primary);
  }

  function run(action, param) {
    const fn = actions[action];
    if (fn) fn(param);
    refresh(true);
  }

  function modeOf() {
    if (state.onboarding.active) return 'onboarding';
    if (isHelpVisible()) return 'help';
    if (state.quiz.active) return 'quiz';
    if (state.assembly.active) return 'assembly';
    if (state.assembly.completed && state.lastResult) return 'result';
    if (state.selectedId) return 'part';
    return 'menu';
  }

  function addDefaultButtons() {
    const T = getT();
    button(T.menu.switchLang, 'lang');
    button(T.menu.assembly, 'assembly');
    button(T.menu.onboarding, 'tutorial');
    button(T.menu.help, 'help');
    button(state.disassembly.progress > 0.5 ? T.menu.explodeOff : T.menu.explodeOn, 'disassemble');
  }

  function draw() {
    const T = getT();
    buttons = [];
    c.clearRect(0, 0, W, H);

    // фон и рамка
    rr(2, 2, W - 4, H - 4, 26, C.bg, C.teal, 3);
    // затемнённая правая колонка
    rr(344, 96, 654, 646, 18, C.card, C.border, 2);

    c.textAlign = 'left';
    c.textBaseline = 'top';
    c.fillStyle = C.teal;
    c.font = 'bold 12px "Segoe UI", Arial';
    c.fillText('XR · ' + T.brand.title.toUpperCase(), 30, 18);
    c.fillStyle = C.white;
    c.font = 'bold 30px "Segoe UI", Arial';
    c.fillText(T.brand.title, 30, 38);
    c.fillStyle = C.muted;
    c.font = '16px "Segoe UI", Arial';
    c.fillText(T.xr.kicker + ' · v' + version, 30, 75);
    c.textAlign = 'right';
    c.fillStyle = C.teal;
    c.font = 'bold 19px "Segoe UI", Arial';
    c.fillText('WebXR', W - 30, 34);
    c.textAlign = 'left';

    const mode = modeOf();
    let title = T.brand.title;
    let kicker = T.xr.kicker;
    let body = [T.xr.welcome, '', T.xr.controls];

    if (mode === 'onboarding') {
      const steps = T.xr.steps;
      const st = steps[Math.min(state.onboarding.index, steps.length - 1)];
      title = st.title;
      kicker = fill(T.onboarding.kicker, { i: state.onboarding.index + 1, n: steps.length });
      body = [st.text];
      button(state.onboarding.index + 1 >= steps.length ? T.onboarding.start : T.onboarding.next, 'onboarding-next', null, true);
      button(T.onboarding.skip, 'onboarding-skip');
    } else if (mode === 'help') {
      title = T.help.heading;
      kicker = T.help.kicker;
      body = T.xr.help;
      button(T.help.close, 'close-help', null, true);
    } else if (mode === 'quiz') {
      const total = QUIZ_TARGETS.length;
      if (state.quiz.index >= total) {
        title = T.quiz.finishedKicker;
        kicker = T.quiz.finishedTitle;
        const perfect = state.quiz.correct === total;
        body = [fill(T.quiz.finishedTitle, { score: state.quiz.correct, total }), fill(T.quiz.finishedText, { score: state.quiz.correct, tail: perfect ? T.quiz.tailGreat : T.quiz.tailGood })];
        button(T.quiz.again, 'quiz-again', null, true);
        button(T.quiz.close, 'quiz-close');
      } else {
        const target = QUIZ_TARGETS[state.quiz.index];
        title = T.result.quiz;
        kicker = fill(T.quiz.kicker, { i: state.quiz.index + 1, n: total });
        body = [fill(T.quiz.prompt, { name: getPart(target).title }), T.quiz.hint, fill(T.quiz.correct, { score: state.quiz.correct })];
        button(T.quiz.close, 'quiz-close');
      }
    } else if (mode === 'assembly') {
      const order = getOrder();
      const id = order[state.assembly.index];
      if (id) {
        const d = getPart(id);
        title = d.title;
        kicker = fill(T.step.kicker, { i: state.assembly.index + 1, n: order.length });
        body = [
          d.hint,
          '',
          T.step.time + ': ' + formatTime(performance.now() - state.assembly.startedAt),
          T.step.errors + ': ' + state.assembly.mistakes + '   ' + T.step.hints + ': ' + state.assembly.hints
        ];
      }
      button(T.step.exit, 'exit-assembly');
    } else if (mode === 'result') {
      const r = state.lastResult;
      title = T.result.heading;
      kicker = T.result.kicker;
      body = [
        T.result.time + ': ' + formatTime(r.timeMs),
        T.result.errors + ': ' + r.mistakes + '   ' + T.result.hints + ': ' + r.hints + '   ' + T.result.score + ': ' + r.score,
        state.powered ? T.power.ok : T.result.powerHint
      ];
      if (state.bestTime) body.push(fill(T.result.best, { time: formatTime(state.bestTime) }));
      button(T.result.repeat, 'repeat');
      button(T.result.quiz, 'quiz');
      if (!state.powered) button(T.result.power, 'power');
      button(T.result.free, 'free');
      button(T.menu.switchLang, 'lang');
    } else if (mode === 'part') {
      const d = getPart(state.selectedId);
      title = d.title;
      kicker = d.tag;
      body = [d.description, '', ...d.facts.map((f) => '• ' + f)];
      addDefaultButtons();
      button(T.info.close, 'close-card');
    } else {
      addDefaultButtons();
    }

    // кнопки слева (могут быть добавлены выше в разных режимах)
    // ничего дополнительно не рисуем: addButton уже нарисовал

    // правая колонка
    c.fillStyle = C.teal;
    c.font = 'bold 21px "Segoe UI", Arial';
    c.fillText(kicker, 370, 116);
    c.fillStyle = C.white;
    c.font = 'bold 33px "Segoe UI", Arial';
    const titleLines = wrap(title, 'bold 33px "Segoe UI", Arial', 604);
    let ty = 150;
    for (const line of titleLines.slice(0, 3)) {
      c.fillText(line, 370, ty);
      ty += 40;
    }
    ty += 14;
    // тонкая линия
    c.strokeStyle = 'rgba(45,212,191,0.35)';
    c.lineWidth = 2;
    c.beginPath(); c.moveTo(370, ty); c.lineTo(972, ty); c.stroke();
    ty += 20;
    for (const line of body) {
      if (ty > 705) break;
      if (!line) { ty += 12; continue; }
      ty = paragraph(line, 370, ty, 602, '22px "Segoe UI", Arial', 29, C.white);
      ty += 4;
    }

    // нижняя строка
    c.fillStyle = C.muted;
    c.font = '15px "Segoe UI", Arial';
    c.fillText('v' + version + ' · WebXR · ' + T.brand.title, 370, 719);

    c.textBaseline = 'top';
    c.textAlign = 'left';
    texture.needsUpdate = true;
  }

  function signature() {
    return JSON.stringify([
      state.lang, state.selectedId, state.onboarding.active, state.onboarding.index,
      isHelpVisible(), state.quiz.active, state.quiz.index, state.quiz.correct, state.quiz.finished,
      state.assembly.active, state.assembly.index, state.assembly.mistakes, state.assembly.hints,
      state.assembly.completed, state.lastResult && state.lastResult.score,
      Math.round(state.disassembly.progress * 100), state.powered
    ]);
  }

  function refresh(force = false) {
    const sig = signature();
    if (force || sig !== lastSig) {
      lastSig = sig;
      draw();
    }
  }

  function handleUV(uv) {
    if (!uv) return false;
    const px = uv.x * W;
    const py = (1 - uv.y) * H;
    for (const b of buttons) {
      if (px >= b.x && px <= b.x + b.w && py >= b.y && py <= b.y + b.h) {
        run(b.action, b.param);
        return true;
      }
    }
    return false;
  }

  // для тестов и отладки (не используется обычным пользователем)
  function invoke(action) {
    run(action);
  }

  return {
    mesh, canvas, texture,
    refresh, handleUV, invoke,
    setVisible(v) { mesh.visible = !!v; },
    get buttons() { return buttons; }
  };
}
