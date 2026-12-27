# Внутри ПК — версия 2.0

**Локализация, выбор языка и фокус камеры** · основной исполнитель: Назарь М.И.

Стартовый экран выбора языка English / Русский, единый словарь i18n и сохранение выбора в localStorage. Локализованы HUD, меню, справка, обучение, карточки, викторина, названия всех девяти комплектующих. Добавлены 3D-билборд и плавный фокус камеры на выбранной детали.

## Что нового в v2.0

- добавлен стартовый экран выбора языка (English / Русский) и сохранение vpk_lang в localStorage
- создан i18n.js — единый словарь интерфейса и подсказок; переключение языка доступно из панели управления
- локализованы названия, описания и подсказки девяти комплектующих: CPU, CPU Cooler, Motherboard, RAM, GPU, PSU, SSD / NVMe, HDD, Case
- добавлены 3D-билборд с названием, подписи слотов и плавный фокус камеры; сброс камеры сохранён
- обновлены README и скриншоты под v2.0

## Запуск

Из корня репозитория:

```powershell
python -m http.server 8000
```

Откройте <http://localhost:8000/src/>.
Сборка не требуется; Three.js 0.188.0 лежит локально в `src/vendor/`.
Для WebXR нужен HTTPS или localhost и устройство с поддержкой `immersive-vr`.

## Скриншоты этапа

- [01-language.png](screenshots/01-language.png) — `?demo=langscreen`
- [02-main-ru.png](screenshots/02-main-ru.png) — `?demo=scene&lang=ru`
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
| Исходники `src/` | актуальны для v2.0 |
| README / CHANGELOG | актуальны для v2.0 |
| Скриншоты | сняты с v2.0 |
