# Внутри ПК — версия 2.5

**Финальная версия: тестирование и защита** · основной исполнитель: Никифоров Д.А. (основной), Назарь М.И. (проверка)

Финальная сборка v2.5 объединяет полную локализацию, Workbench, процедурные текстуры, grab & drop, WebXR, сборку из 7 шагов, Power-on/POST, Airflow/Data flow и викторину.

## Что нового в v2.5

- зафиксирована финальная сборка v2.5; все функции v2.0–v2.4 включены и проверены

## Запуск

Из корня репозитория:

```powershell
python -m http.server 8000
```

Откройте <http://localhost:8000/src/>.
Сборка не требуется; Three.js 0.188.0 лежит локально в `src/vendor/`.
Для WebXR нужен HTTPS или localhost и устройство с поддержкой `immersive-vr`.

## Скриншоты этапа

- [01-main-ru.png](screenshots/01-main-ru.png) — `?demo=scene&lang=ru`
- [02-main-en.png](screenshots/02-main-en.png) — `?demo=scene&lang=en`
- [03-power-en.png](screenshots/03-power-en.png) — `?demo=power&lang=en`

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
| Исходники `src/` | актуальны для v2.5 |
| README / CHANGELOG | актуальны для v2.5 |
| Скриншоты | сняты с v2.5 |
