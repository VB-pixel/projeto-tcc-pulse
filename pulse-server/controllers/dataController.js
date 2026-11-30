import db from '../database.js';

// 🚀 Função auxiliar para dar XP ao usuário
const darXP = (userId, quantidade) => {
  try {
    db.prepare('UPDATE users SET xp = xp + ? WHERE id = ?').run(quantidade, userId);
  } catch (err) {
    console.error("🚨 Erro ao dar XP:", err.message);
  }
};

// ─── HUMOR ───
export const salvarHumor = (req, res) => {
  const { mood, note, date } = req.body;
  try {
    const stmt = db.prepare('INSERT INTO moods (user_id, mood, note, date) VALUES (?, ?, ?, ?)');
    stmt.run(req.userId, mood, note, date);
    
    darXP(req.userId, 10); // +10 XP
    res.json({ ok: true, message: 'Humor salvo!', xpGanho: 10 });
  } catch (err) {
    console.error("🚨 ERRO NO BANCO (Humor):", err.message);
    res.status(500).json({ error: 'Erro ao salvar humor.' });
  }
};

export const listarHumores = (req, res) => {
  try {
    const moods = db.prepare('SELECT * FROM moods WHERE user_id = ? ORDER BY id DESC LIMIT 7').all(req.userId);
    res.json(moods);
  } catch (err) {
    res.status(500).json({ error: 'Erro ao buscar histórico.' });
  }
};

export const deletarHumor = (req, res) => {
  const { id } = req.params;
  try {
    const stmt = db.prepare('DELETE FROM moods WHERE id = ? AND user_id = ?');
    const info = stmt.run(id, req.userId);
    if (info.changes === 0) return res.status(404).json({ error: 'Registro não encontrado.' });
    res.json({ ok: true, message: 'Registro removido!' });
  } catch (err) {
    res.status(500).json({ error: 'Erro ao deletar.' });
  }
};

// ─── EXERCÍCIOS ───
export const salvarExercicio = (req, res) => {
  const { tipo, duracao, intensidade, nota, date } = req.body;
  try {
    const stmt = db.prepare('INSERT INTO exercises (user_id, type, duration, intensity, note, date) VALUES (?, ?, ?, ?, ?, ?)');
    stmt.run(req.userId, tipo, duracao, intensidade, nota, date);
    
    darXP(req.userId, 15); // +15 XP
    res.json({ ok: true, message: 'Treino salvo!', xpGanho: 15 });
  } catch (err) {
    console.error("🚨 ERRO NO BANCO (Exercício):", err.message);
    res.status(500).json({ error: 'Erro ao salvar exercício.' });
  }
};

export const listarExercicios = (req, res) => {
  try {
    const exs = db.prepare('SELECT * FROM exercises WHERE user_id = ? ORDER BY id DESC LIMIT 7').all(req.userId);
    res.json(exs);
  } catch (err) {
    res.status(500).json({ error: 'Erro ao buscar histórico de exercícios.' });
  }
};

// ─── GRATIDÃO ───
export const salvarGratidao = (req, res) => {
  const { g1, g2, g3, date } = req.body;
  try {
    const stmt = db.prepare('INSERT INTO gratitude (user_id, item1, item2, item3, date) VALUES (?, ?, ?, ?, ?)');
    stmt.run(req.userId, g1, g2, g3, date);
    
    darXP(req.userId, 10); // +10 XP
    res.json({ ok: true, message: 'Gratidão salva!', xpGanho: 10 });
  } catch (err) {
    console.error("🚨 ERRO NO BANCO (Gratidão):", err.message);
    res.status(500).json({ error: 'Erro ao salvar gratidão.' });
  }
};

// ─── ÁGUA ───
export const salvarAgua = (req, res) => {
  const { cups, date } = req.body;
  try {
    const stmt = db.prepare('INSERT INTO water (user_id, cups, date) VALUES (?, ?, ?)');
    stmt.run(req.userId, cups, date);
    
    darXP(req.userId, 5); // +5 XP
    res.json({ ok: true, message: 'Hidratação salva!', xpGanho: 5 });
  } catch (err) {
    console.error("🚨 ERRO NO BANCO (Água):", err.message);
    res.status(500).json({ error: 'Erro ao salvar água.' });
  }
};

// ─── POMODORO ───
export const salvarPomodoro = (req, res) => {
  const { date } = req.body;
  try {
    const stmt = db.prepare('INSERT INTO pomodoro (user_id, date) VALUES (?, ?)');
    stmt.run(req.userId, date);
    
    darXP(req.userId, 20); // +20 XP
    res.json({ ok: true, message: 'Pomodoro salvo!', xpGanho: 20 });
  } catch (err) {
    console.error("🚨 ERRO NO BANCO (Pomodoro):", err.message);
    res.status(500).json({ error: 'Erro ao salvar pomodoro.' });
  }
};