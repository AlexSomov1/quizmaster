const pool = require('../db');

// СОЗДАНИЕ КВИЗА
exports.createQuiz = async (req, res) => {
    try {
        const { title, description, category, timePerQuestion, rules } = req.body;
        const createdBy = req.user.id;

        const newQuiz = await pool.query(
            `INSERT INTO quizzes (title, description, category, time_per_question, rules, created_by) 
       VALUES ($1, $2, $3, $4, $5, $6) 
       RETURNING *`,
            [title, description, category, timePerQuestion || 15, JSON.stringify(rules || {}), createdBy]
        );

        res.status(201).json({ message: 'Квиз создан', quiz: newQuiz.rows[0] });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Ошибка при создании квиза' });
    }
};

// ПОЛУЧЕНИЕ ВСЕХ КВИЗОВ ОРГАНИЗАТОРА
exports.getMyQuizzes = async (req, res) => {
    try {
        const userId = req.user.id;
        const quizzes = await pool.query(
            'SELECT * FROM quizzes WHERE created_by = $1 ORDER BY created_at DESC',
            [userId]
        );
        res.json({ quizzes: quizzes.rows });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Ошибка при получении квизов' });
    }
};

// ДОБАВЛЕНИЕ ВОПРОСА В КВИЗ
exports.addQuestion = async (req, res) => {
    try {
        const { quizId } = req.params;
        const { questionText, questionType, imageUrl, options, correctAnswer, orderIndex } = req.body;

        const quiz = await pool.query('SELECT created_by FROM quizzes WHERE id = $1', [quizId]);
        if (quiz.rows.length === 0) {
            return res.status(404).json({ message: 'Квиз не найден' });
        }
        if (quiz.rows[0].created_by !== req.user.id) {
            return res.status(403).json({ message: 'Нет доступа к этому квизу' });
        }

        const newQuestion = await pool.query(
            `INSERT INTO questions (quiz_id, question_text, question_type, image_url, options, correct_answer, order_index) 
       VALUES ($1, $2, $3, $4, $5, $6, $7) 
       RETURNING *`,
            [quizId, questionText, questionType, imageUrl, JSON.stringify(options), JSON.stringify(correctAnswer), orderIndex]
        );

        res.status(201).json({ message: 'Вопрос добавлен', question: newQuestion.rows[0] });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Ошибка при добавлении вопроса' });
    }
};

// ПОЛУЧЕНИЕ ВОПРОСОВ КВИЗА
exports.getQuizQuestions = async (req, res) => {
    try {
        const { quizId } = req.params;
        const questions = await pool.query(
            'SELECT * FROM questions WHERE quiz_id = $1 ORDER BY order_index ASC',
            [quizId]
        );
        res.json({ questions: questions.rows });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Ошибка при получении вопросов' });
    }
};

// ПОЛУЧИТЬ ВОПРОСЫ ПО КОДУ КОМНАТЫ
exports.getQuestionsByRoomCode = async (req, res) => {
    try {
        const { roomCode } = req.params;

        const result = await pool.query(
            `SELECT q.* FROM questions q
       JOIN rooms r ON q.quiz_id = r.quiz_id
       WHERE r.room_code = $1
       ORDER BY q.order_index ASC`,
            [roomCode]
        );

        res.json({ questions: result.rows });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Ошибка при получении вопросов' });
    }
};

// СОЗДАНИЕ КОМНАТЫ
exports.createRoom = async (req, res) => {
    try {
        const { quizId } = req.params;
        const createdBy = req.user.id;
        const roomCode = Math.random().toString(36).substring(2, 6).toUpperCase();

        const newRoom = await pool.query(
            `INSERT INTO rooms (room_code, quiz_id, created_by, status) 
       VALUES ($1, $2, $3, 'waiting') 
       RETURNING *`,
            [roomCode, quizId, createdBy]
        );

        res.status(201).json({ message: 'Комната создана', room: newRoom.rows[0] });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Ошибка при создании комнаты' });
    }
};

// СОХРАНЕНИЕ РЕЗУЛЬТАТОВ КВИЗА
exports.saveQuizResults = async (req, res) => {
    try {
        const { roomId, results } = req.body; // results = [{userId, username, score, answers}]

        // Сохраняем результаты для каждого участника
        for (const result of results) {
            await pool.query(
                `INSERT INTO quiz_history (user_id, room_id, final_score, place) 
           VALUES ($1, $2, $3, $4)
           ON CONFLICT (user_id, room_id) DO UPDATE SET final_score = $3, place = $4`,
                [result.userId, roomId, result.score, result.place || null]
            );
        }

        res.json({ message: 'Результаты сохранены' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Ошибка при сохранении результатов' });
    }
};