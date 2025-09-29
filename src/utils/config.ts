import dotenv from 'dotenv';
import { BotConfig } from '../types';

dotenv.config();

export function getBotConfig(): BotConfig {
  const botToken = process.env.BOT_TOKEN;
  const assistantNickname = process.env.BOT_ASSISTANT_NICKNAME;
  const webhookUrl = process.env.WEBHOOK_URL;
  const port = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;
  const targetGroupId = process.env.TARGET_GROUP_ID;

  if (!botToken) {
    throw new Error('BOT_TOKEN is required');
  }

  if (!assistantNickname) {
    throw new Error('BOT_ASSISTANT_NICKNAME is required');
  }

  if (!targetGroupId) {
    throw new Error('TARGET_GROUP_ID is required');
  }

  return {
    botToken,
    assistantNickname,
    webhookUrl,
    port,
    targetGroupId
  };
}

export function isProduction(): boolean {
  return process.env.NODE_ENV === 'production';
}
