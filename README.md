# Vocabulary AI

Персональный словарь с ИИ-помощником. Добавляйте слова, учите их через карточки с интервальным повторением, получайте примеры предложений от ИИ.

→ Подробная архитектура: [docs/2026-02-22-architecture.md](docs/2026-02-22-architecture.md)

## Статус

- Реализованы: auth, слова (CRUD), группы (CRUD), SRS-сессия, AI-примеры, Chrome extension (MVP).
- В работе: деплой и production-полировка.

## Быстрый старт (локально)

**Требования:** Node.js 22+, pnpm, Docker

```bash
# 1. Клонировать и установить зависимости
pnpm install

# 2. Настроить переменные окружения
cp .env.example .env
# Заполнить AUTH_GOOGLE_ID, AUTH_GOOGLE_SECRET, GEMINI_API_KEY
# DATABASE_URL и AUTH_SECRET уже заполнены для локальной разработки

# 3. Запустить PostgreSQL в Docker
docker compose up -d

# 4. Применить миграции БД
pnpm exec prisma migrate dev

# 5. Запустить приложение
pnpm dev
```

Открыть: http://localhost:3000

## Настройка Google OAuth

1. Перейти на [console.cloud.google.com](https://console.cloud.google.com/)
2. APIs & Services → Credentials → Create OAuth 2.0 Client ID
3. Authorized redirect URI: `http://localhost:3000/api/auth/callback/google`
4. Скопировать Client ID и Secret в `.env`

## Настройка ИИ

**Разработка (бесплатно):** Установить [Ollama](https://ollama.com), запустить `ollama pull qwen3:8b`

**Продакшн (бесплатно):** Получить ключ на [aistudio.google.com](https://aistudio.google.com/app/apikey), добавить в `GEMINI_API_KEY`

Если в production недоступны дефолтные модели, зафиксируйте рабочую модель:

```bash
GEMINI_MODEL="gemini-2.0-flash"
```

Либо задайте свой список fallback-моделей:

```bash
GEMINI_MODELS="gemini-2.0-flash,gemini-1.5-flash,gemma-3-27b-it"
```

## Браузерное расширение

1. Открыть `chrome://extensions/`
2. Включить "Developer mode"
3. "Load unpacked" → выбрать папку `extension/`

## Деплой (Vercel + Supabase)

```bash
# 1. Создать проект на supabase.com, скопировать DATABASE_URL
# 2. В Vercel -> Project Settings -> Environment Variables добавить:
#    DATABASE_URL, AUTH_SECRET, AUTH_URL, AUTH_TRUST_HOST,
#    GEMINI_API_KEY, NEXT_PUBLIC_AUTH_GOOGLE_ENABLED
#    (и AUTH_GOOGLE_ID + AUTH_GOOGLE_SECRET, если нужен вход через Google)
# 3. Build Command уже зафиксирован в vercel.json: pnpm build:vercel
#    (скрипт применит prisma migrate deploy перед next build)
# 4. AUTH_URL выставить в URL продакшн-сайта, например:
#    AUTH_URL="https://vocabulary-ai.vercel.app"
vercel --prod
```

Если Google OAuth не нужен, установите `NEXT_PUBLIC_AUTH_GOOGLE_ENABLED="false"` и не задавайте `AUTH_GOOGLE_ID`/`AUTH_GOOGLE_SECRET`.

## Команды

| Команда | Описание |
|---|---|
| `pnpm dev` | Запуск в режиме разработки |
| `pnpm build` | Production сборка |
| `pnpm build:vercel` | Сборка для Vercel + `prisma migrate deploy` |
| `pnpm db:migrate:deploy` | Применить миграции в production |
| `pnpm db:generate` | Сгенерировать Prisma client |
| `pnpm exec prisma studio` | GUI для базы данных |
| `pnpm exec prisma migrate dev` | Применить новые миграции |
| `docker compose up -d` | Запустить PostgreSQL |
| `docker compose down` | Остановить PostgreSQL |
