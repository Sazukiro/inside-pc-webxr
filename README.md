# Внутри ПК — версия 2.3

**Grab & drop, обучение, WebXR и FPS** · основной исполнитель: Никифоров Д.А.

Детали на столе можно перетаскивать мышью или касанием: raycast, проверка попадания в слот, зелёный/красный отклик и звук. Обновлён онбординг на двух языках, добавлен stats.js, сохранён WebXR с выбором лучом и телепортом.

## Что нового в v2.3

- добавлен grab & drop для мыши/касания: захват детали на столе, перенос, проверка попадания в слот, возврат при ошибке
- добавлены звуки grab/drop, тосты и подсветка нужного слота; ошибка увеличивает счётчик ошибок
- онбординг из пяти шагов на выбранном языке сохраняет факт прохождения в localStorage
- подключён stats.js; WebXR-режим сохраняет VRButton, лучи контроллеров и телепорт
- обновлены README и скриншоты под v2.3

## Запуск

Из корня репозитория:

```powershell
python -m http.server 8000
```

Откройте <http://localhost:8000/src/>.
Сборка не требуется; Three.js 0.188.0 лежит локально в `src/vendor/`.
Для WebXR нужен HTTPS или localhost и устройство с поддержкой `immersive-vr`.

## Скриншоты этапа

- [01-assembly.png](screenshots/01-assembly.png) — `?demo=assembly&done=0&lang=ru`
- [02-onboarding-en.png](screenshots/02-onboarding-en.png) — `?demo=onboarding&lang=en`
- [03-main-en.png](screenshots/03-main-en.png) — `?demo=scene&lang=en`

## Материалы версии

- [CHANGELOG.md](CHANGELOG.md) — изменения версии.
- [build-link.txt](build-link.txt) — локальная ссылка и шаблон публикации.

## Состав

- `src/` — приложение: `index.html`, `style.css`, `main.js`, `scene.js`, `data.js`, `i18n.js`, `textures.js`, `audio.js`, `version.js`, `vendor/`.
- `screenshots/` — три снимка именно этой версии.

## Проверка

- Запуск: `python -m http.server 8000` из корня, затем URL выше.
- Для проверки языка добавьте `?lang=en` или `?lang=ru`; для демо-состояний — `?demo=scene|selected|inspect|disassembly|onboarding|assembly|result|quiz|power|flow`.

## Статус артефактов

| Артефакт | Статус |
|---|---|
| Исходники `src/` | актуальны для v2.3 |
| README / CHANGELOG | актуальны для v2.3 |
| Скриншоты | сняты с v2.3 |
