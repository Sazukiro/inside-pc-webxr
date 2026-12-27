// Мобильный DOM-интерфейс для WebXR immersive-ar.
// Это не CSS2D-панель: overlay показывается браузером поверх камеры через dom-overlay.
export function createARUI({ root, state, getT, getPart, getOrder, formatTime, version, actions, isHelpVisible }) {
  root.innerHTML = `
    <div class="ar-top">
      <div class="ar-line"><span class="ar-kicker"></span><span class="ar-version"></span></div>
      <div class="ar-status"></div>
    </div>
    <div class="ar-crosshair" aria-hidden="true"></div>
    <div class="ar-info"></div>
    <div class="ar-buttons"></div>
  `;
  root.style.display = 'none';
  const statusEl = root.querySelector('.ar-status');
  const infoEl = root.querySelector('.ar-info');
  const buttonsEl = root.querySelector('.ar-buttons');
  const kickerEl = root.querySelector('.ar-kicker');
  const versionEl = root.querySelector('.ar-version');
  let message = null;
  let messageTimer = null;
  let lastSig = '';

  function notify(text, duration = 2600) {
    message = text;
    if (messageTimer) clearTimeout(messageTimer);
    messageTimer = setTimeout(() => { message = null; messageTimer = null; refresh(true); }, duration);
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

  function esc(s) {
    return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function add(buttons, label, action, cls = '') {
    buttons.push(`<button class="ar-btn ${cls}" data-action="${action}">${esc(label)}</button>`);
  }

  function renderButtons(mode, T) {
    const buttons = [];
    const placed = !!state.arPlaced;
    if (mode === 'onboarding') {
      const last = state.onboarding.index + 1 >= T.ar.steps.length;
      add(buttons, last ? T.onboarding.start : T.onboarding.next, 'onboarding-next', 'ar-primary');
      add(buttons, T.onboarding.skip, 'onboarding-skip');
    } else if (mode === 'help') {
      add(buttons, T.help.close, 'close-help', 'ar-primary');
    } else if (mode === 'quiz') {
      const total = getOrder().length;
      if (state.quiz.index >= 5) {
        add(buttons, T.quiz.again, 'quiz-again', 'ar-primary');
        add(buttons, T.quiz.close, 'quiz-close');
      } else {
        add(buttons, T.ar.answer, 'arSelect', 'ar-primary');
        add(buttons, T.quiz.close, 'quiz-close');
      }
    } else if (mode === 'assembly') {
      add(buttons, T.ar.install, 'arSelect', 'ar-primary');
      add(buttons, T.step.exit, 'exit-assembly');
    } else if (mode === 'result') {
      add(buttons, T.result.repeat, 'repeat');
      add(buttons, T.result.quiz, 'quiz');
      if (!state.powered) add(buttons, T.result.power, 'power', 'ar-primary');
      add(buttons, T.result.free, 'free');
      add(buttons, T.menu.switchLang, 'lang');
    } else {
      add(buttons, placed ? T.ar.replace : T.ar.place, 'arPlace', 'ar-primary');
      if (placed) {
        add(buttons, T.ar.select, 'arSelect', 'ar-primary');
        add(buttons, T.menu.switchLang, 'lang');
        add(buttons, T.menu.assembly, 'assembly');
        add(buttons, T.menu.onboarding, 'tutorial');
        add(buttons, T.menu.help, 'help');
        add(buttons, state.disassembly.progress > 0.5 ? T.menu.explodeOff : T.menu.explodeOn, 'disassemble');
        if (mode === 'part') add(buttons, T.info.close, 'closeCard');
      } else {
        add(buttons, T.menu.switchLang, 'lang');
        add(buttons, T.menu.onboarding, 'tutorial');
        add(buttons, T.menu.help, 'help');
      }
    }
    add(buttons, T.ar.exit, 'exitAR', 'ar-exit');
    buttonsEl.innerHTML = buttons.join('');
  }

  function render() {
    const T = getT();
    const mode = modeOf();
    const placed = !!state.arPlaced;
    let title = T.brand.title;
    let kicker = T.ar.kicker;
    let text = placed ? T.ar.placed : T.ar.hint;
    let facts = [];

    if (mode === 'onboarding') {
      const st = T.ar.steps[Math.min(state.onboarding.index, T.ar.steps.length - 1)];
      title = st.title;
      kicker = String(state.onboarding.index + 1) + ' / ' + T.ar.steps.length;
      text = st.text;
    } else if (mode === 'help') {
      title = T.help.heading;
      kicker = T.ar.kicker;
      text = T.ar.help[0];
      facts = T.ar.help.slice(1);
    } else if (mode === 'quiz') {
      if (state.quiz.index >= 5) {
        title = T.quiz.finishedTitle.replace('{score}', state.quiz.correct).replace('{total}', 5);
        kicker = T.quiz.finishedKicker;
        text = T.quiz.finishedText.replace('{score}', state.quiz.correct).replace('{tail}', state.quiz.correct === 5 ? T.quiz.tailGreat : T.quiz.tailGood);
      } else {
        const target = ['cpu', 'gpu', 'ram', 'ssd', 'cooler'][state.quiz.index];
        title = getPart(target).title;
        kicker = T.quiz.kicker.replace('{i}', state.quiz.index + 1).replace('{n}', 5);
        text = T.quiz.prompt.replace('{name}', getPart(target).title);
      }
    } else if (mode === 'assembly') {
      const order = getOrder();
      const id = order[state.assembly.index];
      if (id) {
        const d = getPart(id);
        title = d.title;
        kicker = T.step.kicker.replace('{i}', state.assembly.index + 1).replace('{n}', order.length);
        text = d.hint;
        facts = [
          T.step.time + ': ' + formatTime(performance.now() - state.assembly.startedAt),
          T.step.errors + ': ' + state.assembly.mistakes,
          T.step.hints + ': ' + state.assembly.hints
        ];
      }
    } else if (mode === 'result') {
      const r = state.lastResult;
      title = T.result.heading;
      kicker = T.result.kicker;
      text = T.result.time + ': ' + formatTime(r.timeMs) + ' · ' + T.result.errors + ': ' + r.mistakes + ' · ' + T.result.score + ': ' + r.score;
      facts = [state.powered ? T.power.ok : T.result.powerHint];
      if (state.bestTime) facts.push(T.result.best.replace('{time}', formatTime(state.bestTime)));
    } else if (mode === 'part') {
      const d = getPart(state.selectedId);
      title = d.title;
      kicker = d.tag;
      text = d.description;
      facts = d.facts;
    }

    kickerEl.textContent = T.brand.title + ' · ' + kicker;
    versionEl.textContent = 'v' + version;
    const status = message || (state.arPlaced ? T.ar.placed : T.ar.hint);
    statusEl.textContent = status;
    statusEl.className = 'ar-status' + (state.arPlaced ? ' is-placed' : '');
    infoEl.innerHTML = `<h2>${esc(title)}</h2><p>${esc(text)}</p>` +
      (facts.length ? `<ul>${facts.map((f) => `<li>${esc(f)}</li>`).join('')}</ul>` : '');
    renderButtons(mode, T);
    root.dataset.mode = mode;
    root.dataset.placed = state.arPlaced ? '1' : '0';
  }

  function signature() {
    return JSON.stringify([
      state.lang, state.arPlaced, state.arHasHit, state.selectedId,
      state.onboarding.active, state.onboarding.index, isHelpVisible(),
      state.quiz.active, state.quiz.index, state.quiz.correct, state.quiz.finished,
      state.assembly.active, state.assembly.index, state.assembly.mistakes, state.assembly.hints,
      state.assembly.completed, state.lastResult && state.lastResult.score,
      Math.round(state.disassembly.progress * 100), state.powered, message
    ]);
  }

  function refresh(force = false) {
    const sig = signature();
    if (force || sig !== lastSig) { lastSig = sig; render(); }
  }

  root.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-action]');
    if (!btn) return;
    const fn = actions[btn.dataset.action];
    if (fn) fn();
    refresh(true);
  });

  return {
    root, refresh, notify,
    show() { root.style.display = ''; refresh(true); },
    hide() { root.style.display = 'none'; },
    get buttons() { return [...buttonsEl.querySelectorAll('button[data-action]')].map((b) => b.dataset.action); }
  };
}
