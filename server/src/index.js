const express = require('express');
const cors = require('cors');
const http = require('http');
const { Server } = require('socket.io');
require('dotenv').config();

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
    cors: {
        origin: "http://localhost:5173",
        methods: ["GET", "POST"]
    }
});

app.use(cors());
app.use(express.json());

app.use('/api/auth', require('./routes/auth'));
app.use('/api/quizzes', require('./routes/quizRoutes'));

app.get('/', (req, res) => {
    res.json({ message: 'Quiz API + WebSocket работает! ' });
});

// Хранилище комнат в памяти
const rooms = {};
const activeTimers = {};

io.on('connection', (socket) => {
    console.log(`🔌 Новый клиент подключился: ${socket.id}`);

    // 1. Организатор создает комнату
    socket.on('organizer_create_room', (data) => {
        const { roomCode, organizerId } = data;
        rooms[roomCode] = {
            organizerSocketId: socket.id,
            organizerId,
            participants: [],
            pendingRequests: []
        };
        socket.join(roomCode);
        console.log(` Организатор создал комнату ${roomCode}`);
    });

    // 2. Участник запрашивает подключение
    socket.on('request_join', (data) => {
        const { roomCode, userId, username } = data;

        if (!rooms[roomCode]) {
            socket.emit('join_error', { message: 'Комната не найдена' });
            return;
        }

        rooms[roomCode].pendingRequests.push({
            socketId: socket.id,
            userId,
            username
        });

        io.to(rooms[roomCode].organizerSocketId).emit('new_join_request', {
            userId,
            username,
            socketId: socket.id
        });

        console.log(`📝 ${username} запрашивает вход в комнату ${roomCode}`);
    });

    // 3. Организатор принимает участника
    socket.on('accept_participant', (data) => {
        const { roomCode, userId, username, participantSocketId } = data;

        if (!rooms[roomCode]) return;

        rooms[roomCode].pendingRequests = rooms[roomCode].pendingRequests.filter(
            r => r.userId !== userId
        );

        const participantData = { userId, username, socketId: participantSocketId };
        rooms[roomCode].participants.push(participantData);

        const participantSocket = io.sockets.sockets.get(participantSocketId);
        if (participantSocket) {
            participantSocket.join(roomCode);
            participantSocket.emit('join_accepted', { roomCode });
        }

        io.to(roomCode).emit('user_joined', { userId, username });
        console.log(`✅ ${username} принят в комнату ${roomCode}`);
    });

    // 4. Организатор отклоняет участника
    socket.on('reject_participant', (data) => {
        const { roomCode, userId, participantSocketId } = data;

        if (!rooms[roomCode]) return;

        rooms[roomCode].pendingRequests = rooms[roomCode].pendingRequests.filter(
            r => r.userId !== userId
        );

        const participantSocket = io.sockets.sockets.get(participantSocketId);
        if (participantSocket) {
            participantSocket.emit('join_rejected', { message: 'Организатор отклонил ваш запрос' });
        }

        console.log(`❌ Участник ${userId} отклонен из комнаты ${roomCode}`);
    });

    // 5. Организатор запускает вопрос
    socket.on('start_question', (data) => {
        const { roomCode, questionData, timeLimit } = data;
        const endTime = Date.now() + (timeLimit * 1000);

        if (activeTimers[roomCode]) {
            clearTimeout(activeTimers[roomCode].timeoutId);
        }

        activeTimers[roomCode] = {
            endTime,
            timeoutId: setTimeout(() => {
                io.to(roomCode).emit('time_expired');
                delete activeTimers[roomCode];
                console.log(`⏰ Время вышло в комнате ${roomCode}`);
            }, timeLimit * 1000)
        };

        io.to(roomCode).emit('new_question', {
            questionData,
            timeLimit,
            endTime
        });

        console.log(`▶️ Запуск вопроса в комнате ${roomCode}, endTime: ${endTime}, duration: ${timeLimit}s`);
    });

    // 6. Участник отправляет ответ
    socket.on('submit_answer', (data) => {
        const { roomCode, userId, username, questionId, answer, timeSpent } = data;
        io.to(roomCode).emit('player_answered', {
            userId, username, answer, timeSpent
        });
    });

    // 7. Организатор завершает квиз и отправляет результаты
    socket.on('finish_quiz', (data) => {
        const { roomCode, results } = data;
        io.to(roomCode).emit('quiz_finished', { results });
        console.log(` Квиз завершён в комнате ${roomCode}`);
    });

    // 8. Отключение
    socket.on('disconnect', () => {
        console.log(`❌ Клиент отключился: ${socket.id}`);
        Object.keys(rooms).forEach(roomCode => {
            rooms[roomCode].participants = rooms[roomCode].participants.filter(
                p => p.socketId !== socket.id
            );
            rooms[roomCode].pendingRequests = rooms[roomCode].pendingRequests.filter(
                r => r.socketId !== socket.id
            );
        });
    });
});

const PORT = process.env.PORT || 3001;

server.listen(PORT, () => {
    console.log(`🚀 Сервер запущен на http://localhost:${PORT}`);
});