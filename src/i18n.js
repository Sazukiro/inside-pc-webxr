// Единый словарь локализации. Ключи одинаковы для ru и en.
// Форматирование: {name}, {n}, {i}, {total} и т.п. подставляет функция fill().
export const TEXTS = {
  ru: {
    meta: { title: 'Внутри ПК — интерактивная модель устройства компьютера' },
    lang: { choose: 'Выберите язык', sub: 'Choose your language', ru: 'Русский', en: 'English' },
    brand: { title: 'ВНУТРИ ПК', subtitle: 'интерактивная модель устройства компьютера' },
    xr: {
      kicker: 'WebXR-интерфейс',
      welcome: 'Наведите луч контроллера на деталь и нажмите trigger. Меню с кнопками находится слева и следует за взглядом.',
      controls: 'Поворачивайте голову, чтобы осмотреться. Луч выбирает детали и кнопки. Телепорт — по кольцам на полу.',
      steps: [
        { title: 'Вы в WebXR', text: 'Сцена и стол перед вами. Луч контроллера — ваш курсор. Меню с кнопками находится слева и следует за взглядом.' },
        { title: 'Осмотр', text: 'Поворачивайте голову, чтобы осмотреться. Наведите луч на деталь и нажмите trigger — откроется карточка на XR-панели.' },
        { title: 'Разборка', text: 'Кнопка «Разобрать» переносит детали на Workbench, «Собрать» возвращает их. Ползунок в XR не используется — применяйте кнопки.' },
        { title: 'Сборка', text: 'Нажмите «Сборка по шагам». Порядок: PSU → Motherboard → CPU → Cooler → RAM → GPU → SSD → HDD. Нажимайте trigger на нужной детали.' },
        { title: 'Финал', text: 'После сборки нажмите «Включить ПК». Затем можно пройти викторину. Для выхода используйте системное меню шлема.' }
      ],
      help: [
        'Луч контроллера: наведите на деталь или кнопку и нажмите trigger.',
        'Поворот головы — обзор; телепорт — наведите луч на кольцо на полу и нажмите trigger.',
        '«Сборка по шагам» запускает порядок; нажимайте trigger на нужной детали.',
        '«Разобрать» / «Собрать» переносят детали на Workbench и обратно.',
        '«Включить ПК» доступно после сборки; «Викторина» — после результата.',
        'Язык переключается кнопкой в XR-меню.',
        'Выход — системной кнопкой шлема; после выхода DOM-меню вернётся на экран.'
      ]
    },
    start: {
      kicker: 'WebXR · интерактивная 3D-модель',
      title: 'ВНУТРИ ПК',
      lead: 'Рассмотрите системный блок со всех сторон, узнайте назначение каждого компонента и соберите компьютер по шагам — прямо в браузере, без установки.',
      chips: ['3D-осмотр', '8 шагов сборки', 'WebXR', 'работает на ноутбуке и смартфоне'],
      button: 'Запустить 3D-тур',
      hint: 'Вращение камеры — зажмите и потяните · масштаб — колесо мыши · выбор детали — нажатие. Сенсорные жесты поддерживаются.',
      version: 'Версия {v} · WebXR · Three.js'
    },
    ar: {
      kicker: 'AR-режим',
      hint: 'Наведите телефон на стол или пол. Когда появится кольцо-маркер, нажмите «Поставить».',
      placed: 'Модель размещена. Наведите перекрестие на деталь и нажмите «Выбрать».',
      noSurface: 'Поверхность не найдена. Медленно проведите телефоном по столу или полу.',
      select: 'Выбрать', install: 'Установить', answer: 'Ответить', place: 'Поставить', replace: 'Переставить', exit: 'Выйти из AR',
      steps: [
        { title: 'Вы в AR', text: 'Наведите телефон на ровный стол или пол. Когда появится кольцо-маркер, нажмите «Поставить».' },
        { title: 'Осмотр', text: 'Поворачивайте телефон — камера следует за ним. Перекрестие в центре экрана помогает целиться.' },
        { title: 'Выбор', text: 'Наведите перекрестие на деталь и нажмите «Выбрать». В карточке появится описание.' },
        { title: 'Сборка', text: 'Нажмите «Сборка по шагам» и выбирайте нужную деталь кнопкой «Установить».' },
        { title: 'Финал', text: 'После сборки нажмите «Включить ПК». Викторина и выход — кнопками на экране.' }
      ],
      help: [
        'Поставить: наведите телефон на стол или пол, дождитесь кольца и нажмите «Поставить».',
        'Выбрать: наведите перекрестие на деталь и нажмите кнопку действия.',
        'Поворот телефона — обзор; перемещение телефона — движение камеры.',
        'Сборка по шагам: порядок PSU → Motherboard → CPU → Cooler → RAM → GPU → SSD → HDD.',
        'Разобрать/Собрать переносит детали на Workbench и обратно.',
        'Выйти из AR — кнопка на экране.'
      ]
    },
    menu: {
      kicker: 'ПАНЕЛЬ УПРАВЛЕНИЯ', heading: 'Что исследовать?', inspect: 'Осмотреть', assembly: 'Сборка по шагам',
      onboarding: 'Обучение', help: 'Помощь', reset: 'Сбросить камеру', disassembly: 'Разборка',
      explodeOn: 'Разобрать', explodeOff: 'Собрать', switchLang: 'English', version: 'Версия {v}',
      xrChecking: 'WebXR: проверяется…', xrAvailable: 'WebXR: доступен', xrUnavailable: 'WebXR: недоступен в этом браузере',
      dataflow: 'Потоки данных', subsystems: 'Подсистемы',
      subsystemPower: 'Питание', subsystemCompute: 'Вычисления', subsystemStorage: 'Хранение', subsystemCooling: 'Охлаждение',
      slot: 'Слот'
    },
    info: {
      inspect: 'Осмотреть', close: 'Закрыть', back: 'Назад',
      inspectHint: 'Зажмите и потяните деталь, чтобы вращать её.',
      dragHint: 'Деталь можно перетащить на стол или в корпус.'
    },
    onboarding: {
      kicker: 'ОБУЧЕНИЕ · {i} ИЗ {n}', next: 'Далее', start: 'Начать', skip: 'Пропустить',
      steps: [
        { title: 'Добро пожаловать', text: 'Это интерактивная 3D-модель системного блока. Внутри — материнская плата, процессор, кулер, память, накопители, видеокарта и блок питания.' },
        { title: 'Вращайте и приближайте', text: 'Зажмите левую кнопку мыши и потяните, чтобы повернуть камеру. Колесо мыши — масштаб. На сенсорном экране: один палец — вращение, два пальца — масштаб.' },
        { title: 'Выбирайте компоненты', text: 'Нажмите на деталь — появится карточка с описанием. Кнопка «Осмотреть» перенесёт деталь к камере; вращайте её перетаскиванием.' },
        { title: 'Разбирайте и собирайте', text: 'Ползунок «Разборка» разносит компоненты, а кнопка «Собрать» возвращает их на место. Режим «Сборка по шагам» предлагает установить детали по порядку.' },
        { title: 'Язык и справка', text: 'Язык можно переключить в панели управления в любой момент. Кнопка «Помощь» и клавиша H открывают справку по всем действиям.' }
      ]
    },
    help: {
      kicker: 'СПРАВКА', heading: 'Как управлять', close: 'Понятно',
      lines: [
        '<b>Камера:</b> зажать левую кнопку мыши (или один палец) и потянуть; колесо мыши (или два пальца) — масштаб.',
        '<b>Выбор:</b> нажать на деталь; в карточке — описание и кнопка «Осмотреть».',
        '<b>Осмотр:</b> зажать и потянуть деталь, чтобы вращать; «Назад» возвращает её на место.',
        '<b>Разборка:</b> ползунок «Разборка» или кнопки «Разобрать» / «Собрать» разносят детали и возвращают их на место.',
        '<b>Сборка:</b> нажмите «Сборка по шагам» и выбирайте нужную деталь.',
        '<b>WebXR:</b> кнопка «Войти в VR» появляется, если браузер и устройство поддерживают immersive-vr. В шлеме доступны выбор лучом и телепорт по кольцам на полу.',
        '<b>Клавиши:</b> Esc — назад/закрыть, R — сбросить камеру, H — справка.'
      ]
    },
    step: {
      kicker: 'СБОРКА · ШАГ {i} ИЗ {n}', time: 'Время', errors: 'Ошибки', hints: 'Подсказки',
      hintBtn: 'Подсказка', exit: 'Выйти'
    },
    toast: {
      installed: 'Верно! {name} установлен.',
      wrong: 'Это {name}. Сейчас нужен: {need}.',
      hint: 'Подсказка: {text}',
      grabbed: 'Деталь взята. Перетащите её в слот.',
      droppedWrong: 'Не тот слот. Нужен: {need}.',
      droppedCloser: 'Перетащите деталь ближе к слоту.',
      quizCorrect: 'Верно!',
      quizWrong: 'Это {name}. Нужно найти: {need}.',
      subsystemOff: 'Подсветка подсистем выключена.'
    },
    result: {
      kicker: 'СБОРКА ЗАВЕРШЕНА', heading: 'Отлично! Системный блок собран.',
      time: 'Время', errors: 'Ошибки', hints: 'Подсказки', score: 'Оценка',
      best: 'Лучшее время: {time}', quiz: 'Викторина', repeat: 'Повторить', free: 'Свободный осмотр',
      power: 'Включить ПК', powerOn: 'ПК включён', powerHint: 'Нажмите Power, чтобы проверить сборку.'
    },
    quiz: {
      kicker: 'ВИКТОРИНА · {i} ИЗ {n}', prompt: 'Найдите на столе: {name}',
      hint: 'Нажмите на деталь в рабочей зоне.', correct: 'Правильно: {score}',
      wrong: 'Это {name}. Нужно найти: {need}.', finishedKicker: 'ВИКТОРИНА ЗАВЕРШЕНА',
      finishedTitle: '{score} из {total}', finishedText: 'Правильных ответов: {score}. {tail}',
      tailGreat: 'Отлично!', tailGood: 'Можно повторить и улучшить результат.',
      again: 'Пройти ещё раз', close: 'Закрыть', quizClosed: 'Викторина закрыта.'
    },
    power: {
      button: 'Включить ПК', off: 'Питание выключено', booting: 'Проверка POST…', ok: 'POST OK — система запущена',
      biosLines: ['POST OK', 'CPU: Ryzen 9 9950X3D', 'RAM: DDR5 2x16 GB', 'GPU: RTX 5080 16 GB', 'SSD: Samsung NVMe 1 TB', 'HDD: 2 TB', 'Boot: OK'],
      postBeep: 'POST'
    },
    flow: { dataflow: 'Потоки данных', on: 'вкл', off: 'выкл' },
    subsystem: { power: 'Питание', compute: 'Вычисления', storage: 'Хранение', cooling: 'Охлаждение', clear: 'Снять подсветку' },
    error: {
      webgl: 'Не удалось запустить 3D-сцену. Откройте страницу в браузере с поддержкой WebGL 2.'
    },
    common: { yes: 'Да', no: 'Нет' }
  },
  en: {
    meta: { title: 'Inside the PC — interactive computer model' },
    lang: { choose: 'Выберите язык', sub: 'Choose your language', ru: 'Русский', en: 'English' },
    brand: { title: 'INSIDE THE PC', subtitle: 'interactive model of a desktop computer' },
    xr: {
      kicker: 'WebXR interface',
      welcome: 'Point the controller ray at a part and press the trigger. The button panel is on your left and follows your view.',
      controls: 'Turn your head to look around. The ray selects parts and buttons. Teleport using the rings on the floor.',
      steps: [
        { title: 'You are in WebXR', text: 'The desk and PC are in front of you. The controller ray is your pointer. The button panel is on your left and follows your view.' },
        { title: 'Explore', text: 'Turn your head to look around. Point the ray at a part and press the trigger — its card appears on the XR panel.' },
        { title: 'Disassembly', text: 'The Disassemble button moves parts to the Workbench; Assemble brings them back. The slider is not used in XR — use the buttons.' },
        { title: 'Assembly', text: 'Press Assembly steps. Order: PSU → Motherboard → CPU → Cooler → RAM → GPU → SSD → HDD. Press the trigger on the required part.' },
        { title: 'Finish', text: 'After assembly press Power on. Then try the quiz. Use the headset system menu to exit.' }
      ],
      help: [
        'Controller ray: point at a part or button and press the trigger.',
        'Head turn — look around; teleport — point the ray at a floor ring and press the trigger.',
        'Assembly steps starts the order; press the trigger on the required part.',
        'Disassemble / Assemble moves parts to the Workbench and back.',
        'Power on is available after assembly; Quiz — after the result.',
        'Switch the language with the button in the XR panel.',
        'Exit with the headset system button; after exit the DOM menu returns to the screen.'
      ]
    },
    start: {
      kicker: 'WebXR · interactive 3D model',
      title: 'INSIDE THE PC',
      lead: 'Explore the system unit from every side, learn what each component does and assemble the computer step by step — right in your browser, with no installation.',
      chips: ['3D exploration', '8 assembly steps', 'WebXR', 'works on a laptop and a smartphone'],
      button: 'Start the 3D tour',
      hint: 'Orbit the camera — click and drag · zoom — mouse wheel · select a part — click. Touch gestures are supported.',
      version: 'Version {v} · WebXR · Three.js'
    },
    ar: {
      kicker: 'AR mode',
      hint: 'Point your phone at a table or floor. When the marker appears, tap “Place”.',
      placed: 'Model placed. Point the crosshair at a part and tap “Select”.',
      noSurface: 'Surface not found. Slowly move the phone over the table or floor.',
      select: 'Select', install: 'Install', answer: 'Answer', place: 'Place', replace: 'Move', exit: 'Exit AR',
      steps: [
        { title: 'You are in AR', text: 'Point your phone at a flat table or the floor. When the marker appears, tap “Place”.' },
        { title: 'Look around', text: 'Turn the phone — the camera follows it. The crosshair in the centre helps you aim.' },
        { title: 'Select', text: 'Point the crosshair at a part and tap “Select”. Its card will appear.' },
        { title: 'Assembly', text: 'Tap “Assembly steps” and choose the required part with the “Install” button.' },
        { title: 'Finish', text: 'After assembly tap “Power on”. The quiz and exit are buttons on the screen.' }
      ],
      help: [
        'Place: point the phone at a table or floor, wait for the ring and tap “Place”.',
        'Select: point the crosshair at a part and tap the action button.',
        'Turn the phone to look around; move it to move the camera.',
        'Assembly steps: PSU → Motherboard → CPU → Cooler → RAM → GPU → SSD → HDD.',
        'Disassemble / Assemble moves parts to the Workbench and back.',
        'Exit AR — the button on the screen.'
      ]
    },
    menu: {
      kicker: 'CONTROL PANEL', heading: 'What would you like to explore?', inspect: 'Inspect', assembly: 'Assembly steps',
      onboarding: 'Tutorial', help: 'Help', reset: 'Reset camera', disassembly: 'Disassembly',
      explodeOn: 'Disassemble', explodeOff: 'Assemble', switchLang: 'Русский', version: 'Version {v}',
      xrChecking: 'WebXR: checking…', xrAvailable: 'WebXR: available', xrUnavailable: 'WebXR: unavailable in this browser',
      dataflow: 'Data flow', subsystems: 'Subsystems',
      subsystemPower: 'Power', subsystemCompute: 'Compute', subsystemStorage: 'Storage', subsystemCooling: 'Cooling',
      slot: 'Slot'
    },
    info: {
      inspect: 'Inspect', close: 'Close', back: 'Back',
      inspectHint: 'Hold and drag the part to rotate it.',
      dragHint: 'The part can be dragged to the workbench or into the case.'
    },
    onboarding: {
      kicker: 'TUTORIAL · {i} OF {n}', next: 'Next', start: 'Start', skip: 'Skip',
      steps: [
        { title: 'Welcome', text: 'This is an interactive 3D model of a desktop computer. Inside are the motherboard, CPU, cooler, RAM, storage drives, graphics card and power supply.' },
        { title: 'Orbit and zoom', text: 'Hold the left mouse button and drag to rotate the camera. Use the mouse wheel to zoom. On a touch screen: one finger rotates, two fingers zoom.' },
        { title: 'Select components', text: 'Click a part to open its information card. The Inspect button brings the part closer to the camera; drag to rotate it.' },
        { title: 'Take apart and assemble', text: 'The Disassembly slider moves the components apart, and Assemble returns them to their places. Assembly steps guides you through the correct order.' },
        { title: 'Language and help', text: 'You can switch the language from the control panel at any time. The Help button and the H key open the controls reference.' }
      ]
    },
    help: {
      kicker: 'HELP', heading: 'Controls', close: 'Got it',
      lines: [
        '<b>Camera:</b> hold the left mouse button (or one finger) and drag; mouse wheel (or two fingers) — zoom.',
        '<b>Selection:</b> click a part; its card shows the description and the Inspect button.',
        '<b>Inspect:</b> hold and drag the part to rotate it; Back returns it to its place.',
        '<b>Disassembly:</b> the Disassembly slider or the Disassemble / Assemble buttons move the parts apart and back.',
        '<b>Assembly:</b> press Assembly steps and choose the required part.',
        '<b>WebXR:</b> the Enter VR button appears if the browser and device support immersive-vr. In the headset, ray selection and floor teleport are available.',
        '<b>Keys:</b> Esc — back/close, R — reset camera, H — help.'
      ]
    },
    step: {
      kicker: 'ASSEMBLY · STEP {i} OF {n}', time: 'Time', errors: 'Mistakes', hints: 'Hints',
      hintBtn: 'Hint', exit: 'Exit'
    },
    toast: {
      installed: 'Correct! {name} installed.',
      wrong: 'This is {name}. Required now: {need}.',
      hint: 'Hint: {text}',
      grabbed: 'Part picked up. Drag it into the slot.',
      droppedWrong: 'Wrong slot. Required: {need}.',
      droppedCloser: 'Drag the part closer to the slot.',
      quizCorrect: 'Correct!',
      quizWrong: 'This is {name}. Find: {need}.',
      subsystemOff: 'Subsystem highlight is off.'
    },
    result: {
      kicker: 'ASSEMBLY COMPLETE', heading: 'Great! The computer is assembled.',
      time: 'Time', errors: 'Mistakes', hints: 'Hints', score: 'Score',
      best: 'Best time: {time}', quiz: 'Quiz', repeat: 'Try again', free: 'Free exploration',
      power: 'Power on', powerOn: 'PC is on', powerHint: 'Press Power to test the build.'
    },
    quiz: {
      kicker: 'QUIZ · {i} OF {n}', prompt: 'Find on the workbench: {name}',
      hint: 'Click a part in the workbench area.', correct: 'Correct: {score}',
      wrong: 'This is {name}. Find: {need}.', finishedKicker: 'QUIZ COMPLETE',
      finishedTitle: '{score} of {total}', finishedText: 'Correct answers: {score}. {tail}',
      tailGreat: 'Excellent!', tailGood: 'Try again to improve your result.',
      again: 'Play again', close: 'Close', quizClosed: 'Quiz closed.'
    },
    power: {
      button: 'Power on', off: 'Power off', booting: 'POST check…', ok: 'POST OK — system started',
      biosLines: ['POST OK', 'CPU: Ryzen 9 9950X3D', 'RAM: DDR5 2x16 GB', 'GPU: RTX 5080 16 GB', 'SSD: Samsung NVMe 1 TB', 'HDD: 2 TB', 'Boot: OK'],
      postBeep: 'POST'
    },
    flow: { dataflow: 'Data flow', on: 'on', off: 'off' },
    subsystem: { power: 'Power', compute: 'Compute', storage: 'Storage', cooling: 'Cooling', clear: 'Clear highlight' },
    error: {
      webgl: 'The 3D scene could not start. Open the page in a browser with WebGL 2 support.'
    },
    common: { yes: 'Yes', no: 'No' }
  }
};

export function fill(template, vars = {}) {
  return String(template).replace(/\{(\w+)\}/g, (_, k) => (vars[k] !== undefined ? vars[k] : '{' + k + '}'));
}
