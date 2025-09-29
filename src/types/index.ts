export interface User {
  id: number;
  telegramId: number;
  username?: string;
  firstName?: string;
  lastName?: string;
  createdAt: string;
}

export interface Question {
  id: number;
  userId: number;
  questionText: string;
  isAnonymous: boolean;
  status: 'pending' | 'answered' | 'rejected';
  createdAt: string;
  answeredAt?: string;
  answerText?: string;
}

export interface Consultation {
  id: number;
  userId: number;
  preferredDate?: string;
  preferredTime?: string;
  status: 'pending' | 'confirmed' | 'cancelled';
  createdAt: string;
  confirmedAt?: string;
  notes?: string;
}

export interface BotConfig {
  botToken: string;
  assistantNickname: string;
  webhookUrl: string | undefined;
  port: number;
  targetGroupId: string;
}

export type BotState = 'idle' | 'waiting_for_question' | 'waiting_for_consultation_details';
