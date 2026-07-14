const express = require('express');
const router = express.Router();
const quizController = require('../controllers/quizController');
const authMiddleware = require('../middleware/authMiddleware');

// ============================================
// ПУБЛИЧНЫЕ РОУТЫ (без авторизации)
// Должны быть ДО router.use(authMiddleware)
// ============================================

// Получить вопросы по коду комнаты (нужно для организатора и участников)
router.get('/rooms/:roomCode/questions', quizController.getQuestionsByRoomCode);

// ============================================
// ЗАЩИЩЕННЫЕ РОУТЫ (требуют авторизации)
// ============================================
router.use(authMiddleware);

// Создание нового квиза
router.post('/', quizController.createQuiz);

// Получение всех квизов текущего организатора
router.get('/my', quizController.getMyQuizzes);

// Добавление вопроса в квиз
router.post('/:quizId/questions', quizController.addQuestion);

// Получение всех вопросов квиза
router.get('/:quizId/questions', quizController.getQuizQuestions);

// Создание комнаты для квиза
router.post('/:quizId/rooms', quizController.createRoom);

// Сохранение результатов квиза
router.post('/rooms/:roomId/results', quizController.saveQuizResults);

module.exports = router;