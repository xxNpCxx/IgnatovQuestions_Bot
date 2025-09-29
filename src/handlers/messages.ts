import { Context } from 'telegraf';
import { Database } from '../database/sqlite';
import { CommandHandlers } from './commands';
import { getBotConfig } from '../utils/config';

export class MessageHandlers {
  private db: Database;
  private commandHandlers: CommandHandlers;

  constructor(database: Database, commandHandlers: CommandHandlers) {
    this.db = database;
    this.commandHandlers = commandHandlers;
  }

  async handleAnyMessage(ctx: Context): Promise<void> {
    const userId = ctx.from?.id;
    const message = ctx.message;
    if (!userId || !message) return;

    const userState = this.commandHandlers.getUserState(userId);
    switch (userState) {
      case 'waiting_for_question': {
        await this.handleQuestionAnyType(ctx, userId);
        break;
      }
      case 'waiting_for_consultation_details': {
        if ('text' in message && message.text) {
          await this.handleConsultationSubmission(ctx, userId, message.text);
        } else {
          await ctx.reply('Пожалуйста, отправьте текст с деталями для консультации или /cancel для отмены.');
        }
        break;
      }
      default: {
        await this.handleUnknownMessage(ctx);
      }
    }
  }

  async handleTextMessage(ctx: Context): Promise<void> {
    const userId = ctx.from?.id;
    const messageText = ctx.message && 'text' in ctx.message ? ctx.message.text : '';
    
    if (!userId || !messageText) return;

    const userState = this.commandHandlers.getUserState(userId);

    switch (userState) {
      case 'waiting_for_question':
        await this.handleQuestionSubmission(ctx, userId, messageText);
        break;
      case 'waiting_for_consultation_details':
        await this.handleConsultationSubmission(ctx, userId, messageText);
        break;
      default:
        await this.handleUnknownMessage(ctx);
    }
  }

  private async handleQuestionAnyType(ctx: Context, userId: number): Promise<void> {
    try {
      const message = ctx.message;
      if (!message || !ctx.chat) return;

      const { targetGroupId } = getBotConfig();

      // Заголовок, который хотим добавить
      const header = '🆕 Новый анонимный вопрос от пользователя:';

      if ('text' in message && message.text) {
        // Сохраняем текст в БД и отправляем одним сообщением (заголовок + текст)
        const user = await this.db.getUserByTelegramId(userId);
        if (!user) {
          await ctx.reply('❌ Ошибка: пользователь не найден. Используйте /start для регистрации.');
          return;
        }
        await this.db.createQuestion(user.id, message.text, true);
        await ctx.telegram.sendMessage(targetGroupId, `${header}\n\n${message.text}`);
      } else if ('photo' in message || 'video' in message || 'document' in message || 'audio' in message || 'animation' in message) {
        // Для медиа с поддержкой подписи используем copyMessage с новой caption
        const caption = 'caption' in message && message.caption ? `${header}\n\n${message.caption}` : header;
        await ctx.telegram.copyMessage(
          targetGroupId,
          ctx.chat.id,
          message.message_id,
          { caption }
        );
      } else {
        // Для типов без подписи (например, voice, video_note) отправим два сообщения
        await ctx.telegram.sendMessage(targetGroupId, header);
        await ctx.telegram.copyMessage(targetGroupId, ctx.chat.id, message.message_id);
      }

      this.commandHandlers.clearUserState(userId);

      await ctx.reply(
        '✅ Ваш вопрос отправлен коучу анонимно!\n\nОтвет придет в этот же чат, когда коуч его обработает.',
        {
          reply_markup: {
            inline_keyboard: [
              [
                { text: '📝 Задать еще вопрос', callback_data: 'ask_question' },
                { text: '📅 Записаться на консультацию', callback_data: 'book_consultation' }
              ]
            ]
          }
        }
      );
    } catch (error) {
      console.error('Error handling question any-type submission:', error);
      await ctx.reply('❌ Произошла ошибка при отправке вопроса. Попробуйте еще раз.');
    }
  }

  private async handleQuestionSubmission(ctx: Context, userId: number, questionText: string): Promise<void> {
    try {
      // Получаем пользователя из БД
      const user = await this.db.getUserByTelegramId(userId);
      if (!user) {
        await ctx.reply('❌ Ошибка: пользователь не найден. Используйте /start для регистрации.');
        return;
      }

      // Сохраняем вопрос
      await this.db.createQuestion(user.id, questionText, true);
      
      // Копируем исходное сообщение в целевую группу (анонимно)
      if (ctx.chat && ctx.message && 'message_id' in ctx.message) {
        const { targetGroupId } = getBotConfig();
        await ctx.telegram.copyMessage(
          targetGroupId,
          ctx.chat.id,
          ctx.message.message_id
        );
      }
      
      this.commandHandlers.clearUserState(userId);

      await ctx.reply(
        '✅ Ваш вопрос отправлен коучу анонимно!\n\nОтвет придет в этот же чат, когда коуч его обработает.',
        {
          reply_markup: {
            inline_keyboard: [
              [
                { text: '📝 Задать еще вопрос', callback_data: 'ask_question' },
                { text: '📅 Записаться на консультацию', callback_data: 'book_consultation' }
              ]
            ]
          }
        }
      );

      // Лог для отладки
      console.log(`New anonymous question (copied to group) from user ${userId}`);
      
    } catch (error) {
      console.error('Error handling question submission:', error);
      await ctx.reply('❌ Произошла ошибка при отправке вопроса. Попробуйте еще раз.');
    }
  }

  private async handleConsultationSubmission(ctx: Context, userId: number, detailsText: string): Promise<void> {
    try {
      // Получаем пользователя из БД
      const user = await this.db.getUserByTelegramId(userId);
      if (!user) {
        await ctx.reply('❌ Ошибка: пользователь не найден. Используйте /start для регистрации.');
        return;
      }

      // Сохраняем заявку на консультацию
      await this.db.createConsultation(user.id, undefined, undefined, detailsText);
      
      this.commandHandlers.clearUserState(userId);

      await ctx.reply(
        `✅ Заявка на консультацию отправлена!\n\nКоуч свяжется с вами через ${process.env.BOT_ASSISTANT_NICKNAME || '@assistant'} для уточнения деталей.`,
        {
          reply_markup: {
            inline_keyboard: [
              [
                { text: '📝 Задать вопрос', callback_data: 'ask_question' },
                { text: '📅 Еще одна консультация', callback_data: 'book_consultation' }
              ]
            ]
          }
        }
      );

      // Уведомляем коуча (в реальном проекте здесь будет отправка уведомления)
      console.log(`New consultation request from user ${userId}: ${detailsText}`);
      
    } catch (error) {
      console.error('Error handling consultation submission:', error);
      await ctx.reply('❌ Произошла ошибка при отправке заявки. Попробуйте еще раз.');
    }
  }

  private async handleUnknownMessage(ctx: Context): Promise<void> {
    await ctx.reply(
      '🤔 Я не понимаю эту команду.\n\nИспользуйте /start для начала работы или /help для справки.',
      {
        reply_markup: {
          inline_keyboard: [
            [
              { text: '🚀 Начать', callback_data: 'start' },
              { text: '❓ Справка', callback_data: 'help' }
            ]
          ]
        }
      }
    );
  }
}
