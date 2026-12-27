# Внутри ПК — версия 2.4

**Сборка из 7 шагов, Power-on/POST, Airflow и Data flow** · основной исполнитель: Назарь М.И. (основной), Никифоров Д.А. (проверка)

Порядок сборки расширен до PSU → Motherboard → CPU → Cooler → RAM → GPU → SSD. Добавлены Power-on/POST-симуляция с LED, вращением вентиляторов, BIOS-текстом и звуком; переключатели Airflow и Data flow; подсветка подсистем; викторина «найди деталь».

## Что нового в v2.4

- порядок сборки: PSU → Motherboard → CPU → Cooler → RAM → GPU → SSD; подсветка текущей детали и слота, локализованные подсказки
- Power-on/POST: кнопка Power, LED-полоска, вращение вентиляторов, BIOS/POST-текст на мониторе, звуковой сигнал
- переключатели Airflow и Data flow; подсветка подсистем «Питание», «Вычисления», «Хранение», «Охлаждение»
- викторина «найди деталь по названию» на выбранном языке, подсчёт правильных ответов, лучший результат в localStorage
- обновлены README и скриншоты под v2.4

## Запуск

Из корня репозитория:

```powershell
python -m http.server 8000
```

Откройте <http://localhost:8000/src/>.
Сборка не требуется; Three.js 0.188.0 лежит локально в `src/vendor/`.
Для WebXR нужен HTTPS или localhost и устройство с поддержкой `immersive-vr`.

## Скриншоты этапа

- [01-assembly.png](screenshots/01-assembly.png) — `?demo=assembly&done=2&lang=ru`
- [02-power.png](screenshots/02-power.png) — `?demo=power&lang=ru`
- [03-flow.png](screenshots/03-flow.png) — `?demo=flow&lang=en`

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
| Исходники `src/` | актуальны для v2.4 |
| README / CHANGELOG | актуальны для v2.4 |
| Скриншоты | сняты с v2.4 |
