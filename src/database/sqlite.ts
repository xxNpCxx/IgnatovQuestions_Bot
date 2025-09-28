import sqlite3 from 'sqlite3';
import { promisify } from 'util';
import { User, Question, Consultation } from '../types';

export class Database {
  private db: sqlite3.Database;

  constructor(dbPath: string = './bot.db') {
    this.db = new sqlite3.Database(dbPath);
    this.initTables();
  }

  private initTables(): void {
    const createUsersTable = `
      CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        telegram_id INTEGER UNIQUE NOT NULL,
        username TEXT,
        first_name TEXT,
        last_name TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `;

    const createQuestionsTable = `
      CREATE TABLE IF NOT EXISTS questions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        question_text TEXT NOT NULL,
        is_anonymous BOOLEAN DEFAULT 1,
        status TEXT DEFAULT 'pending',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        answered_at DATETIME,
        answer_text TEXT,
        FOREIGN KEY (user_id) REFERENCES users (id)
      )
    `;

    const createConsultationsTable = `
      CREATE TABLE IF NOT EXISTS consultations (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        preferred_date TEXT,
        preferred_time TEXT,
        status TEXT DEFAULT 'pending',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        confirmed_at DATETIME,
        notes TEXT,
        FOREIGN KEY (user_id) REFERENCES users (id)
      )
    `;

    this.db.run(createUsersTable);
    this.db.run(createQuestionsTable);
    this.db.run(createConsultationsTable);
  }

  // User methods
  async createUser(telegramId: number, username?: string, firstName?: string, lastName?: string): Promise<number> {
    // Сначала проверяем, существует ли пользователь
    const existingUser = await this.getUserByTelegramId(telegramId);
    if (existingUser) {
      return existingUser.id;
    }

    // Если не существует, создаем нового
    const run = promisify(this.db.run.bind(this.db)) as (sql: string, params: any[]) => Promise<{ lastID: number }>;
    const result = await run(
      'INSERT INTO users (telegram_id, username, first_name, last_name) VALUES (?, ?, ?, ?)',
      [telegramId, username, firstName, lastName]
    );
    
    if (!result || typeof result.lastID !== 'number') {
      throw new Error('Failed to create user: lastID is undefined');
    }
    
    return result.lastID;
  }

  async getUserByTelegramId(telegramId: number): Promise<User | null> {
    try {
      const get = promisify(this.db.get.bind(this.db)) as (sql: string, params: any[]) => Promise<User | null>;
      return await get('SELECT * FROM users WHERE telegram_id = ?', [telegramId]);
    } catch (error) {
      console.error('Error getting user by telegram ID:', error);
      throw new Error('Failed to get user from database');
    }
  }

  // Question methods
  async createQuestion(userId: number, questionText: string, isAnonymous: boolean = true): Promise<number> {
    const run = promisify(this.db.run.bind(this.db)) as (sql: string, params: any[]) => Promise<{ lastID: number }>;
    const result = await run(
      'INSERT INTO questions (user_id, question_text, is_anonymous) VALUES (?, ?, ?)',
      [userId, questionText, isAnonymous]
    );
    
    if (!result || typeof result.lastID !== 'number') {
      throw new Error('Failed to create question: lastID is undefined');
    }
    
    return result.lastID;
  }

  async getPendingQuestions(): Promise<Question[]> {
    try {
      const all = promisify(this.db.all.bind(this.db)) as (sql: string, params: any[]) => Promise<Question[]>;
      return await all('SELECT * FROM questions WHERE status = "pending" ORDER BY created_at ASC', []);
    } catch (error) {
      console.error('Error getting pending questions:', error);
      throw new Error('Failed to get pending questions from database');
    }
  }

  async updateQuestionStatus(questionId: number, status: 'answered' | 'rejected', answerText?: string): Promise<void> {
    try {
      const run = promisify(this.db.run.bind(this.db)) as (sql: string, params: any[]) => Promise<void>;
      const answeredAt = status === 'answered' ? new Date().toISOString() : null;
      await run(
        'UPDATE questions SET status = ?, answered_at = ?, answer_text = ? WHERE id = ?',
        [status, answeredAt, answerText, questionId]
      );
    } catch (error) {
      console.error('Error updating question status:', error);
      throw new Error('Failed to update question status in database');
    }
  }

  // Consultation methods
  async createConsultation(userId: number, preferredDate?: string, preferredTime?: string, notes?: string): Promise<number> {
    const run = promisify(this.db.run.bind(this.db)) as (sql: string, params: any[]) => Promise<{ lastID: number }>;
    const result = await run(
      'INSERT INTO consultations (user_id, preferred_date, preferred_time, notes) VALUES (?, ?, ?, ?)',
      [userId, preferredDate, preferredTime, notes]
    );
    
    if (!result || typeof result.lastID !== 'number') {
      throw new Error('Failed to create consultation: lastID is undefined');
    }
    
    return result.lastID;
  }

  async getPendingConsultations(): Promise<Consultation[]> {
    try {
      const all = promisify(this.db.all.bind(this.db)) as (sql: string, params: any[]) => Promise<Consultation[]>;
      return await all('SELECT * FROM consultations WHERE status = "pending" ORDER BY created_at ASC', []);
    } catch (error) {
      console.error('Error getting pending consultations:', error);
      throw new Error('Failed to get pending consultations from database');
    }
  }

  async updateConsultationStatus(consultationId: number, status: 'confirmed' | 'cancelled', notes?: string): Promise<void> {
    try {
      const run = promisify(this.db.run.bind(this.db)) as (sql: string, params: any[]) => Promise<void>;
      const confirmedAt = status === 'confirmed' ? new Date().toISOString() : null;
      await run(
        'UPDATE consultations SET status = ?, confirmed_at = ?, notes = ? WHERE id = ?',
        [status, confirmedAt, notes, consultationId]
      );
    } catch (error) {
      console.error('Error updating consultation status:', error);
      throw new Error('Failed to update consultation status in database');
    }
  }

  close(): void {
    this.db.close();
  }
}
