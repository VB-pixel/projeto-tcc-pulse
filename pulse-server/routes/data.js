import 'dotenv/config';
import express from 'express';
import jwt from 'jsonwebtoken';
import { 
  salvarHumor, listarHumores, deletarHumor,
  salvarExercicio, listarExercicios,
  salvarGratidao, salvarAgua, salvarPomodoro
} from '../controllers/dataController.js';

const router = express.Router();

// Fallback mantido para garantir que o sistema não caia se o .env falhar
const JWT_SECRET = process.env.JWT_SECRET || 'pulse_tcc_secret_key'; 

const auth = (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'Acesso negado.' });
  
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.userId = decoded.id; 
    next();
  } catch (err) {
    res.status(401).json({ error: 'Token inválido ou expirado.' });
  }
};

// ─── ROTAS DE HUMOR ───
router.post('/mood', auth, salvarHumor);
router.get('/mood', auth, listarHumores);
router.delete('/mood/:id', auth, deletarHumor);

// ─── ROTAS DE EXERCÍCIO ───
router.post('/exercise', auth, salvarExercicio);
router.get('/exercise', auth, listarExercicios);

// ─── ROTAS DE GRATIDÃO, ÁGUA E POMODORO ───
router.post('/gratitude', auth, salvarGratidao);
router.post('/water', auth, salvarAgua);
router.post('/pomodoro', auth, salvarPomodoro);

export default router;