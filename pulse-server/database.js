// pulse-server/database.js
import Database from 'better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const db = new Database(path.join(__dirname, 'pulse.db'));

// Ativa chaves estrangeiras (para deletar dados se o usuário for deletado)
db.pragma('foreign_keys = ON');

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    course TEXT,
    role TEXT DEFAULT 'aluno', -- 'aluno' ou 'professor'
    xp INTEGER DEFAULT 0,          -- 🚀 NOVO: Para a Gamificação
    streak INTEGER DEFAULT 0,      -- 🚀 NOVO: Para a Gamificação
    last_login TEXT,               -- 🚀 NOVO: Para calcular os dias seguidos
    createdAt TEXT DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS moods (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    mood TEXT NOT NULL,
    note TEXT,
    date TEXT NOT NULL,
    FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS exercises (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    type TEXT NOT NULL,
    duration INTEGER NOT NULL,
    intensity TEXT NOT NULL,
    note TEXT,
    date TEXT NOT NULL,
    FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS gratitude (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    item1 TEXT,
    item2 TEXT,
    item3 TEXT,
    date TEXT NOT NULL,
    FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS water (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    cups INTEGER NOT NULL,
    date TEXT NOT NULL,
    FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS pomodoro (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    date TEXT NOT NULL,
    FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  -- MELHORIA: Criando índices para buscas mais rápidas
  CREATE INDEX IF NOT EXISTS idx_moods_user ON moods(user_id);
  CREATE INDEX IF NOT EXISTS idx_exercises_user ON exercises(user_id);
  CREATE INDEX IF NOT EXISTS idx_gratitude_user ON gratitude(user_id);
  CREATE INDEX IF NOT EXISTS idx_water_user ON water(user_id);
  CREATE INDEX IF NOT EXISTS idx_pomodoro_user ON pomodoro(user_id);
`);

// 🚀 SISTEMA DE MIGRAÇÃO (Para bancos que já existiam)
// Isso adiciona as colunas novas sem apagar os dados antigos.
try {
  db.exec(`ALTER TABLE users ADD COLUMN xp INTEGER DEFAULT 0;`);
  db.exec(`ALTER TABLE users ADD COLUMN streak INTEGER DEFAULT 0;`);
  db.exec(`ALTER TABLE users ADD COLUMN last_login TEXT;`);
  console.log('🔄 Colunas de Gamificação adicionadas ao banco com sucesso!');
} catch (error) {
  // Se as colunas já existirem, o SQLite dá erro. A gente ignora e segue em frente.
}

console.log('🗄️ Banco de dados SQLite conectado com sucesso!');

export default db;