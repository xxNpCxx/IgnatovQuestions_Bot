import { Context } from 'telegraf';
import { CommandHandlers } from './commands';

export class CallbackHandlers {
  private commandHandlers: CommandHandlers;

  constructor(commandHandlers: CommandHandlers) {
    this.commandHandlers = commandHandlers;
  }

  async handleCallback(ctx: Context): Promise<void> {
    if (!ctx.callbackQuery || !('data' in ctx.callbackQuery)) return;
    
    const callbackData = ctx.callbackQuery.data;
    const userId = ctx.from?.id;

    if (!userId || !callbackData) return;

    // Подтверждаем получение callback
    await ctx.answerCbQuery();

    switch (callbackData) {
      case 'start':
        await this.commandHandlers.handleStart(ctx);
        break;
      case 'help':
        await this.commandHandlers.handleHelp(ctx);
        break;
      case 'ask_question':
        await this.commandHandlers.handleQuestion(ctx);
        break;
      case 'book_consultation':
        await this.commandHandlers.handleConsultation(ctx);
        break;
      default:
        await ctx.reply('❌ Неизвестная команда. Используйте /start для начала работы.');
    }
  }
}
