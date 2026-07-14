const jwt = require('jsonwebtoken');

module.exports = (req, res, next) => {
    try {
        // Берем токен из заголовка Authorization: "Bearer <token>"
        const authHeader = req.headers.authorization;
        if (!authHeader) {
            return res.status(401).json({ message: 'Пользователь не авторизован' });
        }

        const token = authHeader.split(' ')[1];
        if (!token) {
            return res.status(401).json({ message: 'Пользователь не авторизован' });
        }

        // Расшифровываем токен
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        req.user = decoded; // Добавляем данные пользователя в запрос
        next();
    } catch (e) {
        return res.status(401).json({ message: 'Пользователь не авторизован' });
    }
};