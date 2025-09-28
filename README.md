# Telegram Bot для Анонимных Вопросов

Telegram-бот для анонимных вопросов коучу и записи на консультацию.

## 🚀 Возможности

- 📝 Анонимные вопросы коучу
- 📅 Запись на консультацию
- 💾 SQLite база данных для хранения данных
- 🔗 Webhook поддержка для продакшена
- ☁️ Готов к деплою на Render.com

## 🛠 Технологии

- **TypeScript** - строгая типизация
- **Telegraf** - Telegram Bot API
- **SQLite3** - база данных
- **Express** - webhook сервер

## 📋 Требования

- Node.js >= 18.0.0
- npm или yarn
- Telegram Bot Token

## 🚀 Быстрый старт

### 1. Клонирование и установка

```bash
git clone <repository-url>
cd telegram-anonymous-questions-bot
npm install
```

### 2. Настройка окружения

Скопируйте `env.example` в `.env` и заполните переменные:

```bash
cp env.example .env
```

Отредактируйте `.env`:

```env
BOT_TOKEN=your_bot_token_here
BOT_ASSISTANT_NICKNAME=@your_assistant_nickname
WEBHOOK_URL=https://your-app-name.onrender.com
PORT=3000
NODE_ENV=development
```

### 3. Запуск в режиме разработки

```bash
npm run dev
```

### 4. Сборка и запуск

```bash
npm run build
npm start
```

## ☁️ Деплой на Render.com

### Автоматический деплой (рекомендуется)

1. Подключите репозиторий к Render.com
2. Render.com автоматически обнаружит `render.yaml` и настроит сервис
3. Добавьте переменные окружения в настройках сервиса:
   - `BOT_TOKEN` - токен вашего бота
   - `BOT_ASSISTANT_NICKNAME` - ник ассистента
4. Деплой произойдет автоматически

### Ручная настройка

1. Подключите репозиторий к Render.com
2. Выберите тип сервиса "Web Service"
3. Укажите следующие настройки:
   - **Build Command**: `npm install && npm run build`
   - **Start Command**: `npm start`
   - **Environment**: `Node`
4. Добавьте переменные окружения в настройках сервиса
5. Деплой произойдет автоматически

## 📁 Структура проекта

```
src/
├── database/          # Работа с базой данных
│   └── sqlite.ts
├── handlers/          # Обработчики команд и сообщений
│   ├── commands.ts
│   ├── messages.ts
│   └── callbacks.ts
├── types/             # TypeScript типы
│   └── index.ts
├── utils/             # Утилиты
│   └── config.ts
└── index.ts           # Главный файл
```

## 🔧 API

### Команды бота

- `/start` - Начать работу с ботом
- `/help` - Справка
- `/question` - Задать анонимный вопрос
- `/consultation` - Записаться на консультацию
- `/cancel` - Отменить текущее действие

### Webhook endpoints

- `POST /webhook` - Telegram webhook
- `GET /health` - Health check для Render.com

## 📊 База данных

### Таблицы

- **users** - Пользователи бота
- **questions** - Анонимные вопросы
- **consultations** - Заявки на консультацию

## 🔒 Безопасность

- Все вопросы отправляются анонимно
- Пользовательские данные хранятся в зашифрованном виде
- Webhook защищен проверкой подписи Telegram

## 📝 Разработка

### Скрипты

```bash
npm run dev          # Запуск в режиме разработки
npm run dev:watch    # Запуск с автоперезагрузкой
npm run build        # Сборка TypeScript
npm start            # Запуск продакшен версии
```

### Линтинг

```bash
npm run lint         # Проверка кода
npm run lint:fix     # Автоисправление
```

## 🤝 Вклад в проект

1. Форкните репозиторий
2. Создайте ветку для новой функции
3. Внесите изменения
4. Добавьте тесты
5. Создайте Pull Request

## 📄 Лицензия

MIT License

## 👨‍💻 Автор

Vasilij Ignatov
