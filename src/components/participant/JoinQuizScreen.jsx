import React, { useState } from 'react';
import { Trophy, Clock } from 'lucide-react';
import { socket } from '../../config/constants';

const JoinQuizScreen = ({ onJoin }) => {
    const [roomCode, setRoomCode] = useState('');
    const [username, setUsername] = useState('');
    const [waiting, setWaiting] = useState(false);
    const [error, setError] = useState('');

    const handleJoin = () => {
        if (!roomCode || !username) return;
        const code = roomCode.toUpperCase();
        const userId = Date.now().toString();

        localStorage.setItem('currentUserId', userId);
        localStorage.setItem('currentUsername', username);

        // Отправляем запрос на подключение
        socket.emit('request_join', { roomCode: code, userId, username });
        setWaiting(true);
        setError('');

        // Слушаем ответ от организатора
        socket.on('join_accepted', (data) => {
            onJoin({ roomCode: code, username, userId });
        });

        socket.on('join_rejected', (data) => {
            setError(data.message);
            setWaiting(false);
        });

        socket.on('join_error', (data) => {
            setError(data.message);
            setWaiting(false);
        });
    };

    if (waiting) {
        return (
            <div className="min-h-screen bg-indigo-600 flex items-center justify-center p-4">
                <div className="bg-white p-8 rounded-2xl shadow-2xl w-full max-w-sm text-center">
                    <Clock size={64} className="mx-auto text-indigo-600 mb-4 animate-pulse" />
                    <h2 className="text-2xl font-bold mb-4">Ожидание подтверждения...</h2>
                    <p className="text-gray-600">Организатор рассматривает ваш запрос на подключение</p>
                    {error && <div className="mt-4 bg-red-100 text-red-700 p-3 rounded-lg">{error}</div>}
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-indigo-600 flex items-center justify-center p-4">
            <div className="bg-white p-8 rounded-2xl shadow-2xl w-full max-w-sm text-center">
                <Trophy size={48} className="mx-auto text-indigo-600 mb-4" />
                <h2 className="text-2xl font-bold mb-6">Присоединиться к квизу</h2>
                {error && <div className="bg-red-100 text-red-700 p-3 rounded-lg mb-4">{error}</div>}
                <input type="text" placeholder="Код комнаты (напр. A7X9)"
                    className="w-full p-4 text-center text-2xl tracking-widest border-2 border-indigo-100 rounded-xl mb-4 focus:border-indigo-500 outline-none uppercase"
                    value={roomCode} onChange={(e) => setRoomCode(e.target.value.toUpperCase())} maxLength={4} />
                <input type="text" placeholder="Ваше имя" className="w-full p-3 border border-gray-200 rounded-lg mb-6"
                    value={username} onChange={(e) => setUsername(e.target.value)} />
                <button onClick={handleJoin} className="w-full bg-indigo-600 text-white py-3 rounded-xl font-bold text-lg hover:bg-indigo-700 transition">
                    Запросить подключение
                </button>
            </div>
        </div>
    );
};

export default JoinQuizScreen;