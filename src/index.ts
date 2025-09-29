import { Telegraf, Context } from 'telegraf';
import { Database } from './database/sqlite';
import { CommandHandlers } from './handlers/commands';
import { MessageHandlers } from './handlers/messages';
import { CallbackHandlers } from './handlers/callbacks';
import { getBotConfig, isProduction } from './utils/config';

async function main(): Promise<void> {
  try {
    // Получаем конфигурацию
    const config = getBotConfig();
    console.log('Bot configuration loaded successfully');

    // Инициализируем базу данных
    const database = new Database();
    console.log('Database initialized');

    // Создаем бота
    const bot = new Telegraf(config.botToken);

    // Инициализируем обработчики
    const commandHandlers = new CommandHandlers(database);
    const messageHandlers = new MessageHandlers(database, commandHandlers);
    const callbackHandlers = new CallbackHandlers(commandHandlers);

    // Регистрируем команды
    bot.start((ctx) => commandHandlers.handleStart(ctx));
    bot.help((ctx) => commandHandlers.handleHelp(ctx));
    bot.command('question', (ctx) => commandHandlers.handleQuestion(ctx));
    bot.command('consultation', (ctx) => commandHandlers.handleConsultation(ctx));
    bot.command('cancel', (ctx) => commandHandlers.handleCancel(ctx));

    // Регистрируем обработчики сообщений (любой тип)
    bot.on('message', (ctx) => messageHandlers.handleAnyMessage(ctx));

    // Регистрируем обработчики callback-кнопок
    bot.on('callback_query', (ctx) => callbackHandlers.handleCallback(ctx));

    // Обработка ошибок
    bot.catch((err: unknown, ctx: Context) => {
      console.error('Bot error:', err);
      if (ctx) {
        ctx.reply('❌ Произошла ошибка. Попробуйте позже.').catch(console.error);
      }
    });

    // Запуск бота
    if (isProduction() && config.webhookUrl) {
      // Webhook режим для продакшена
      const webhookUrl = `${config.webhookUrl}/webhook`;
      await bot.telegram.setWebhook(webhookUrl);
      console.log(`Webhook set to: ${webhookUrl}`);

      // Запускаем Express сервер для webhook
      const express = require('express');
      const app = express();
      
      app.use(express.json());
      app.use(bot.webhookCallback('/webhook'));
      
      // Health check endpoint для Render.com
      app.get('/health', (_req: any, res: any) => {
        res.status(200).json({ status: 'ok', timestamp: new Date().toISOString() });
      });

      app.listen(config.port, () => {
        console.log(`Bot webhook server started on port ${config.port}`);
      });
    } else {
      // Polling режим для разработки
      await bot.launch();
      console.log('Bot started in polling mode');
    }

    // Graceful shutdown
    process.once('SIGINT', () => {
      console.log('Shutting down bot...');
      bot.stop('SIGINT');
      database.close();
    });

    process.once('SIGTERM', () => {
      console.log('Shutting down bot...');
      bot.stop('SIGTERM');
      database.close();
    });

  } catch (error) {
    console.error('Failed to start bot:', error);
    process.exit(1);
  }
}

// Запускаем бота
main().catch((error) => {
  console.error('Unhandled error:', error);
  process.exit(1);
});
