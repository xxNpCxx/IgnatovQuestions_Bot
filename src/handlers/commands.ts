import { Context } from 'telegraf';
import { Database } from '../database/sqlite';
import { BotState } from '../types';

export class CommandHandlers {
  private db: Database;
  private userStates: Map<number, BotState> = new Map();

  constructor(database: Database) {
    this.db = database;
  }

  async handleStart(ctx: Context): Promise<void> {
    const userId = ctx.from?.id;
    if (!userId) return;

    // Регистрируем пользователя
    await this.db.createUser(
      userId,
      ctx.from?.username,
      ctx.from?.first_name,
      ctx.from?.last_name
    );

    const welcomeMessage = `
👋 Добро пожаловать в бот для анонимных вопросов!

Здесь вы можете:
• 📝 Задать анонимный вопрос коучу
• 📅 Записаться на консультацию

Выберите действие:
    `;

    await ctx.reply(welcomeMessage, {
      reply_markup: {
        inline_keyboard: [
          [
            { text: '📝 Задать анонимный вопрос', callback_data: 'ask_question' },
            { text: '📅 Записаться на консультацию', callback_data: 'book_consultation' }
          ]
        ]
      }
    });
  }

  async handleHelp(ctx: Context): Promise<void> {
    const helpMessage = `
ℹ️ Справка по боту

<b>Основные команды:</b>
/start - Начать работу с ботом
/help - Показать эту справку
/question - Задать анонимный вопрос
/consultation - Записаться на консультацию

<b>Как это работает:</b>
1. Задайте вопрос через кнопку "📝 Задать вопрос"
2. Ваш вопрос будет отправлен коучу анонимно
3. Ответ придет в этот же чат

<b>Для записи на консультацию:</b>
1. Нажмите "📅 Записаться на консультацию"
2. Укажите удобное время
3. Коуч свяжется с вами через ${process.env.BOT_ASSISTANT_NICKNAME || '@assistant'}
    `;

    await ctx.reply(helpMessage, { parse_mode: 'HTML' });
  }

  async handleQuestion(ctx: Context): Promise<void> {
    const userId = ctx.from?.id;
    if (!userId) return;

    this.userStates.set(userId, 'waiting_for_question');

    await ctx.reply(
      '✍🏼 Напишите свой вопрос \n\nТакже можно отправлять голосовые сообщения, кружочки, фото, видео или стикеры\n\n❗️ Бот не публикует аккаунты авторов и не передает личные данные.\n\nДля отмены отправьте /cancel',
      { reply_markup: { remove_keyboard: true } }
    );
  }

  async handleConsultation(ctx: Context): Promise<void> {
    const userId = ctx.from?.id;
    if (!userId) return;

    this.userStates.set(userId, 'waiting_for_consultation_details');

    await ctx.reply(
      '📅 Для записи на консультацию укажите:\n\n• Предпочтительную дату\n• Удобное время\n• Дополнительные пожелания\n\nДля отмены отправьте /cancel',
      { reply_markup: { remove_keyboard: true } }
    );
  }

  async handleCancel(ctx: Context): Promise<void> {
    const userId = ctx.from?.id;
    if (!userId) return;

    this.userStates.delete(userId);

    await ctx.reply('❌ Действие отменено. Используйте /start для начала работы.');
  }

  getUserState(userId: number): BotState | undefined {
    return this.userStates.get(userId);
  }

  setUserState(userId: number, state: BotState): void {
    this.userStates.set(userId, state);
  }

  clearUserState(userId: number): void {
    this.userStates.delete(userId);
  }
}
