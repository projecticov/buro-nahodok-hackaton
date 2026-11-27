# Развёртывание: GitHub Pages + Cloudflare Worker

Проект подготовлен так, чтобы статическая PWA публиковалась на GitHub Pages, а приватный ключ Gemini хранился только в Cloudflare Worker. Учебный прогресс и адаптивное ранжирование живут в localStorage и работают без сети. Cloudflare D1 `buro-nahodok` уже создан, таблицы схемы применены; Worker связан с ним через binding `DB`. База пока предназначена для каталога контент-паков, а локальный профиль ученика в неё не отправляется.

## Что уже автоматизировано в репозитории

- `.github/workflows/pages.yml` собирает только браузерный сайт из `scripts/build-pages.py` и публикует его через GitHub Pages Actions. Worker-файлы не попадают в Pages artifact.
- `.github/workflows/worker.yml` выкладывает Cloudflare Worker при изменении backend-кода и обновляет Worker secret из GitHub Actions secret.
- `wrangler.toml` ограничивает CORS origin адресом `https://projecticov.github.io`.
- `api-config.js` содержит только публичный URL Worker, не секрет. Пустое значение означает, что AI-функции пока не подключены.
- В офлайне PWA загружает закэшированные тексты, изображения и интерфейс; ответы/профиль/ранжирование сохраняются локально. Задания с `requiresAI` автоматически пропускаются, если браузер офлайн. AI-подсказки скрываются офлайн. Если соединение пропадает прямо во время AI-проверки, этот вопрос пропускается без локальной имитации AI-оценки.

## Нужные настройки аккаунтов (один раз)

1. В репозитории GitHub `projecticov/buro-nahodok-hackaton` открой **Settings → Pages** и выбери **GitHub Actions** как источник публикации.
2. В **Settings → Secrets and variables → Actions** добавь repository secrets:
   - `CLOUDFLARE_API_TOKEN` — токен Cloudflare с правом редактировать Workers для аккаунта;
   - `CLOUDFLARE_ACCOUNT_ID` — Account ID;
   - `GEMINI_API_KEY` — API key Google AI. Он не должен попадать в файлы, коммиты или сообщения чата.
3. После первого Worker deploy возьми его URL вида `https://detektiv-smyslov-api.<workers-subdomain>.workers.dev` и добавь в GitHub **Actions variable** с именем `API_BASE_URL` (это публичный адрес, не секрет).
4. Повтори запуск Pages workflow (Actions → Publish PWA to GitHub Pages → Run workflow). После этого веб-приложение сможет обращаться к AI backend.

Cloudflare token можно создать в **My Profile → API Tokens** с минимальными правами для Workers Scripts (Edit) и account metadata (Read); не используй Global API Key. Если API Token не должен храниться в GitHub, backend можно выкладывать вручную через `npx wrangler login` в доверенной локальной среде.

## Локальная проверка Pages build

```bash
python3 scripts/build-pages.py
# Содержимое для Pages появится в ./site; backend там отсутствует.
```

Проверки JS:

```bash
node --check app.js
node --check adaptive.js
node --check rauka-content.js
node --check worker.js
node --check sw.js
```

После первого HTTPS открытия браузер установит Service Worker. Для офлайн-теста: открыть PWA онлайн, дождаться загрузки историй, затем включить авиарежим/DevTools Offline и перезагрузить страницу.
