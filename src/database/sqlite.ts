import sqlite3 from 'sqlite3';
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
    return new Promise((resolve, reject) => {
      this.db.run(
        'INSERT INTO users (telegram_id, username, first_name, last_name) VALUES (?, ?, ?, ?)',
        [telegramId, username, firstName, lastName],
        function(this: sqlite3.RunResult, err: Error | null) {
          if (err) {
            console.error('Error creating user:', err);
            reject(new Error('Failed to create user in database'));
          } else {
            resolve(this.lastID);
          }
        }
      );
    });
  }

  async getUserByTelegramId(telegramId: number): Promise<User | null> {
    return new Promise((resolve, reject) => {
      this.db.get(
        'SELECT * FROM users WHERE telegram_id = ?',
        [telegramId],
        (err: Error | null, row: User | undefined) => {
          if (err) {
            console.error('Error getting user by telegram ID:', err);
            reject(new Error('Failed to get user from database'));
          } else {
            resolve(row || null);
          }
        }
      );
    });
  }

  // Question methods
  async createQuestion(userId: number, questionText: string, isAnonymous: boolean = true): Promise<number> {
    return new Promise((resolve, reject) => {
      this.db.run(
        'INSERT INTO questions (user_id, question_text, is_anonymous) VALUES (?, ?, ?)',
        [userId, questionText, isAnonymous],
        function(this: sqlite3.RunResult, err: Error | null) {
          if (err) {
            console.error('Error creating question:', err);
            reject(new Error('Failed to create question in database'));
          } else {
            resolve(this.lastID);
          }
        }
      );
    });
  }

  async getPendingQuestions(): Promise<Question[]> {
    return new Promise((resolve, reject) => {
      this.db.all(
        'SELECT * FROM questions WHERE status = "pending" ORDER BY created_at ASC',
        [],
        (err: Error | null, rows: Question[]) => {
          if (err) {
            console.error('Error getting pending questions:', err);
            reject(new Error('Failed to get pending questions from database'));
          } else {
            resolve(rows || []);
          }
        }
      );
    });
  }

  async updateQuestionStatus(questionId: number, status: 'answered' | 'rejected', answerText?: string): Promise<void> {
    return new Promise((resolve, reject) => {
      const answeredAt = status === 'answered' ? new Date().toISOString() : null;
      this.db.run(
        'UPDATE questions SET status = ?, answered_at = ?, answer_text = ? WHERE id = ?',
        [status, answeredAt, answerText, questionId],
        (err: Error | null) => {
          if (err) {
            console.error('Error updating question status:', err);
            reject(new Error('Failed to update question status in database'));
          } else {
            resolve();
          }
        }
      );
    });
  }

  // Consultation methods
  async createConsultation(userId: number, preferredDate?: string, preferredTime?: string, notes?: string): Promise<number> {
    return new Promise((resolve, reject) => {
      this.db.run(
        'INSERT INTO consultations (user_id, preferred_date, preferred_time, notes) VALUES (?, ?, ?, ?)',
        [userId, preferredDate, preferredTime, notes],
        function(this: sqlite3.RunResult, err: Error | null) {
          if (err) {
            console.error('Error creating consultation:', err);
            reject(new Error('Failed to create consultation in database'));
          } else {
            resolve(this.lastID);
          }
        }
      );
    });
  }

  async getPendingConsultations(): Promise<Consultation[]> {
    return new Promise((resolve, reject) => {
      this.db.all(
        'SELECT * FROM consultations WHERE status = "pending" ORDER BY created_at ASC',
        [],
        (err: Error | null, rows: Consultation[]) => {
          if (err) {
            console.error('Error getting pending consultations:', err);
            reject(new Error('Failed to get pending consultations from database'));
          } else {
            resolve(rows || []);
          }
        }
      );
    });
  }

  async updateConsultationStatus(consultationId: number, status: 'confirmed' | 'cancelled', notes?: string): Promise<void> {
    return new Promise((resolve, reject) => {
      const confirmedAt = status === 'confirmed' ? new Date().toISOString() : null;
      this.db.run(
        'UPDATE consultations SET status = ?, confirmed_at = ?, notes = ? WHERE id = ?',
        [status, confirmedAt, notes, consultationId],
        (err: Error | null) => {
          if (err) {
            console.error('Error updating consultation status:', err);
            reject(new Error('Failed to update consultation status in database'));
          } else {
            resolve();
          }
        }
      );
    });
  }

  close(): void {
    this.db.close();
  }
}
