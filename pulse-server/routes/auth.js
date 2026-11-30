import 'dotenv/config';
import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import db from '../database.js';

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET || 'pulse_tcc_secret_key';

// Função auxiliar para pegar a data de hoje no formato YYYY-MM-DD
const getTodayString = () => new Date().toISOString().split('T')[0];

// ─── Rota de REGISTRO ───
router.post('/register', async (req, res) => {
  try {
    const { name, email, password, course } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Preencha todos os campos obrigatórios.' });
    }
    if (password.length < 8) {
      return res.status(400).json({ error: 'A senha precisa ter no mínimo 8 caracteres.' });
    }

    const userExists = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
    if (userExists) {
      return res.status(400).json({ error: 'Este e-mail já está cadastrado.' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const hoje = getTodayString();

    // 🚀 Gamificação: Inicia com 0 XP, Streak de 1 dia e last_login = hoje
    const insert = db.prepare(`
      INSERT INTO users (name, email, password, course, xp, streak, last_login) 
      VALUES (?, ?, ?, ?, 0, 1, ?)
    `);
    const result = insert.run(name, email, hashedPassword, course || '', hoje);

    const token = jwt.sign({ id: result.lastInsertRowid }, JWT_SECRET, { expiresIn: '7d' });

    res.status(201).json({
      message: 'Conta criada com sucesso!',
      token,
      user: { 
        id: result.lastInsertRowid, 
        name, 
        email, 
        course, 
        xp: 0,
        streak: 1
      }
    });

  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Erro ao criar conta.' });
  }
});

// ─── Rota de LOGIN ───
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Preencha e-mail e senha.' });
    }

    const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
    if (!user) {
      return res.status(401).json({ error: 'E-mail ou senha incorretos.' });
    }

    const passwordMatch = await bcrypt.compare(password, user.password);
    if (!passwordMatch) {
      return res.status(401).json({ error: 'E-mail ou senha incorretos.' });
    }

    // 🚀 Lógica de Streak (Dias Seguidos)
    const hoje = getTodayString();
    const ultimoLogin = user.last_login;
    let novoStreak = user.streak || 0;

    if (ultimoLogin !== hoje) {
      const ontem = new Date(Date.now() - 86400000).toISOString().split('T')[0];
      
      if (ultimoLogin === ontem) {
        novoStreak += 1; // Logou ontem e hoje, aumenta!
      } else {
        novoStreak = 1;  // Ficou dias sem logar, reseta para 1
      }
      
      db.prepare('UPDATE users SET streak = ?, last_login = ? WHERE id = ?').run(novoStreak, hoje, user.id);
    }

    const token = jwt.sign({ id: user.id }, JWT_SECRET, { expiresIn: '7d' });

    res.json({
      message: 'Login realizado com sucesso!',
      token,
      user: { 
        id: user.id, 
        name: user.name, 
        email: user.email, 
        course: user.course,
        xp: user.xp || 0,
        streak: novoStreak
      }
    });

  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Erro ao fazer login.' });
  }
});

export default router;