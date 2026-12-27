# Внутри ПК — версия 2.2

**Процедурные текстуры, окружение и геометрия** · основной исполнитель: Назарь М.И.

Добавлены CanvasTexture для PCB, CPU, RAM, GPU, PSU, SSD и HDD; RoomEnvironment + PMREMGenerator; стеклянная панель MeshPhysicalMaterial; фаски RoundedBoxGeometry; InstancedMesh контактов; ограничение devicePixelRatio ≤ 2.

## Что нового в v2.2

- создан textures.js: процедурные CanvasTexture для материнской платы, процессора, памяти, видеокарты, блока питания, SSD и HDD
- подключены RoomEnvironment и PMREMGenerator; материалы MeshStandardMaterial получили metalness/roughness, стекло — MeshPhysicalMaterial
- добавлены RoundedBoxGeometry, радиаторные элементы, лопасти вентиляторов, разъёмы и контакты; контакты RAM собраны в InstancedMesh
- ограничен pixelRatio (не более 2), уменьшено число источников света и теней
- обновлены README и скриншоты под v2.2

## Запуск

Из корня репозитория:

```powershell
python -m http.server 8000
```

Откройте <http://localhost:8000/src/>.
Сборка не требуется; Three.js 0.188.0 лежит локально в `src/vendor/`.
Для WebXR нужен HTTPS или localhost и устройство с поддержкой `immersive-vr`.

## Скриншоты этапа

- [01-textures-ru.png](screenshots/01-textures-ru.png) — `?demo=scene&lang=ru`
- [02-textures-en.png](screenshots/02-textures-en.png) — `?demo=scene&lang=en`
- [03-inspect-gpu.png](screenshots/03-inspect-gpu.png) — `?demo=inspect&part=gpu&lang=en`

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
| Исходники `src/` | актуальны для v2.2 |
| README / CHANGELOG | актуальны для v2.2 |
| Скриншоты | сняты с v2.2 |
