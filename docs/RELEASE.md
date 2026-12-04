# Выпуск HITVALE

## Что уже готово

| Платформа | Что есть | Где взять |
|---|---|---|
| Web | https://mirakbar20.github.io/hitvale/ | GitHub Pages, деплой автоматически из `master` |
| Android (PWA) | установка из браузера, офлайн | та же ссылка, кнопка «Установить» |
| Android (APK/AAB) | `app-universal-release.apk`, `app-universal-release.aab` | Actions → Android build → artifacts |
| Windows | `.msi`, `.exe` (NSIS) | Actions → Desktop build → artifacts |
| Linux | `.deb`, `.AppImage` | Actions → Desktop build → artifacts |

## Подпись Android

Сейчас APK собирается неподписанным (`-unsigned.apk`) — для теста годится, для Play Console нужен подписанный AAB.

1. Создать ключ (один раз, хранить вечно — без него нельзя обновлять приложение):
   ```bash
   keytool -genkeypair -v -keystore hitvale.keystore -alias hitvale \
     -keyalg RSA -keysize 2048 -validity 10000
   ```
2. Положить в GitHub Secrets репозитория `mirakbar20/hitvale`:
   - `ANDROID_KEYSTORE_BASE64` — содержимое файла в base64: `base64 -w0 hitvale.keystore` (Linux) или `[Convert]::ToBase64String([IO.File]::ReadAllBytes("hitvale.keystore"))` (PowerShell);
   - `ANDROID_KEYSTORE_PASSWORD`;
   - `ANDROID_KEY_ALIAS` (например `hitvale`);
   - `ANDROID_KEY_PASSWORD`.
3. Перезапустить workflow «Android build» — AAB соберётся подписанным.

Workflow сам создаёт `keystore.properties`, если секреты заданы; без них сборка остаётся неподписанной и не падает.

## Play Console

- Приложение: `com.hitvale.game` (из `src-tauri/tauri.conf.json`).
- Загружать: `.aab` из артефактов.
- Магазин: категория «Симуляторы», возрастной рейтинг — отметить симуляцию управления и упоминания алкоголя/табака в событиях (если появятся), теги «музыка», «менеджмент».
- Политика конфиденциальности обязательна: игра не собирает данные, но `localStorage` хранит прогресс — описать это.
- Скриншоты: 2–8 на телефон, 1080×1920 или больше; готовые кадры лежат в `qa/` после `npm run qa:responsive`.

## App Store

- Нужен macOS-раннер и Apple Developer ($99/год).
- `npx tauri ios init` на macOS, затем `npx tauri ios build`.
- Пока не автоматизировано: в CI нет macOS с подписью.

## Steam (позже)

- Tauri-сборка под Windows уже есть, нужен Steamworks SDK и обёртка `steamworks-rs`.
- Страница Steam: трейлер, 5+ скриншотов, описание, системные требования.

## Проверка перед публикацией

```bash
npm test && npm run build
npm run qa:responsive && npm run qa:a11y && npm run qa:smoke && npm run qa:pwa
npm run qa:live   # живой GitHub Pages
```
