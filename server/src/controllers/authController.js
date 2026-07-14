const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const pool = require('../db');

// РЕГИСТРАЦИЯ
exports.register = async (req, res) => {
    try {
        const { username, email, password, role = 'participant' } = req.body;

        // 1. Проверяем, есть ли уже такой пользователь
        const userExists = await pool.query('SELECT id FROM users WHERE email = $1', [email]);
        if (userExists.rows.length > 0) {
            return res.status(400).json({ message: 'Пользователь с таким email уже существует' });
        }

        // 2. Хешируем пароль
        const saltRounds = 10;
        const passwordHash = await bcrypt.hash(password, saltRounds);

        // 3. Создаем пользователя в БД
        const newUser = await pool.query(
            'INSERT INTO users (username, email, password_hash, role) VALUES ($1, $2, $3, $4) RETURNING id, username, email, role',
            [username, email, passwordHash, role]
        );

        // 4. Генерируем JWT токен
        const token = jwt.sign(
            { id: newUser.rows[0].id, role: newUser.rows[0].role },
            process.env.JWT_SECRET,
            { expiresIn: '7d' }
        );

        res.status(201).json({
            message: 'Регистрация успешна',
            user: newUser.rows[0],
            token
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Ошибка сервера при регистрации' });
    }
};

// ВХОД (LOGIN)
exports.login = async (req, res) => {
    try {
        const { email, password } = req.body;

        // 1. Ищем пользователя по email
        const user = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
        if (user.rows.length === 0) {
            return res.status(400).json({ message: 'Неверный email или пароль' });
        }

        // 2. Проверяем пароль
        const validPassword = await bcrypt.compare(password, user.rows[0].password_hash);
        if (!validPassword) {
            return res.status(400).json({ message: 'Неверный email или пароль' });
        }

        // 3. Генерируем токен
        const token = jwt.sign(
            { id: user.rows[0].id, role: user.rows[0].role },
            process.env.JWT_SECRET,
            { expiresIn: '7d' }
        );

        // Убираем хеш пароля из ответа
        const { password_hash, ...userWithoutPassword } = user.rows[0];

        res.json({
            message: 'Вход выполнен успешно',
            user: userWithoutPassword,
            token
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Ошибка сервера при входе' });
    }
};