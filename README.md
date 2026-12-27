# Внутри ПК — версия 2.1

**Workbench: стол, слоты и анимация по дуге** · основной исполнитель: Никифоров Д.А.

Перед корпусом появился рабочий стол Workbench с восемью слотами drop zones. Для деталей заданы assembledPos и tablePos; слайдер и кнопки анимируют перенос по дуге с easing, при сборке — обратный путь. Подписи слотов локализованы.

## Что нового в v2.1

- добавлен Workbench: поверхность стола и восемь слотов для PSU, Motherboard, CPU, Cooler, RAM, GPU, SSD и HDD
- для каждой съёмной детали заданы позиции assembledPos и tablePos, а также ориентация на столе
- ползунок «Разборка» интерполирует перенос по дуге; кнопки «Разобрать» / «Собрать» запускают 800-мс анимацию с easing
- подписи слотов и подсказки локализованы на выбранном языке; добавлены звуки взятия и фиксации
- обновлены README и скриншоты под v2.1

## Запуск

Из корня репозитория:

```powershell
python -m http.server 8000
```

Откройте <http://localhost:8000/src/>.
Сборка не требуется; Three.js 0.188.0 лежит локально в `src/vendor/`.
Для WebXR нужен HTTPS или localhost и устройство с поддержкой `immersive-vr`.

## Скриншоты этапа

- [01-workbench-ru.png](screenshots/01-workbench-ru.png) — `?demo=disassembly&lang=ru`
- [02-workbench-en.png](screenshots/02-workbench-en.png) — `?demo=disassembly&lang=en`
- [03-assembly.png](screenshots/03-assembly.png) — `?demo=assembly&done=1&lang=ru`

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
| Исходники `src/` | актуальны для v2.1 |
| README / CHANGELOG | актуальны для v2.1 |
| Скриншоты | сняты с v2.1 |
