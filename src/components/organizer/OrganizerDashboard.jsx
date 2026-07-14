import React, { useState, useEffect } from 'react';
import { Plus, Clock, LogOut, LayoutDashboard, Play } from 'lucide-react';
import { API_URL } from '../../config/constants';

const OrganizerDashboard = ({ user, onLogout, onCreateQuiz, onCreateRoom }) => {
    const [quizzes, setQuizzes] = useState([]);

    useEffect(() => { fetchQuizzes(); }, []);

    const fetchQuizzes = async () => {
        try {
            const token = localStorage.getItem('token');
            const res = await fetch(`${API_URL}/quizzes/my`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            const data = await res.json();
            setQuizzes(data.quizzes || []);
        } catch (err) {
            console.error('Ошибка загрузки квизов:', err);
        }
    };

    const handleCreateRoom = async (quizId) => {
        try {
            const token = localStorage.getItem('token');
            const res = await fetch(`${API_URL}/quizzes/${quizId}/rooms`, {
                method: 'POST',
                headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' }
            });
            const data = await res.json();
            if (data.room) {
                alert(`Комната создана! Код: ${data.room.room_code}`);
                onCreateRoom(data.room.room_code, quizId);
            }
        } catch (err) {
            console.error('Ошибка создания комнаты:', err);
            alert('Ошибка при создании комнаты');
        }
    };

    return (
        <div className="min-h-screen bg-gray-50">
            <header className="bg-white shadow-sm p-4 flex justify-between items-center">
                <h1 className="text-xl font-bold text-indigo-600 flex items-center gap-2">
                    <LayoutDashboard size={20} /> Кабинет: {user.username}
                </h1>
                <button onClick={onLogout} className="text-gray-500 hover:text-red-500 flex items-center gap-1">
                    <LogOut size={18} /> Выход
                </button>
            </header>
            <main className="p-6 max-w-5xl mx-auto">
                <div className="flex justify-between items-center mb-6">
                    <h2 className="text-2xl font-bold text-gray-800">Мои квизы</h2>
                    <button onClick={onCreateQuiz} className="bg-indigo-600 text-white px-4 py-2 rounded-lg flex items-center gap-2 hover:bg-indigo-700 transition">
                        <Plus size={20} /> Создать квиз
                    </button>
                </div>
                {quizzes.length === 0 ? (
                    <div className="text-center py-12 text-gray-500"><p>У вас пока нет квизов. Создайте первый!</p></div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {quizzes.map(quiz => (
                            <div key={quiz.id} className="bg-white p-5 rounded-xl shadow-sm border border-gray-100">
                                <div className="flex justify-between items-start mb-3">
                                    <h3 className="font-bold text-lg">{quiz.title}</h3>
                                    <span className={`text-xs px-2 py-1 rounded-full ${quiz.is_active ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-700'}`}>
                                        {quiz.is_active ? 'Активен' : 'Черновик'}
                                    </span>
                                </div>
                                <p className="text-gray-500 text-sm mb-4">{quiz.description}</p>
                                <p className="text-gray-500 text-sm mb-4">Категория: {quiz.category}</p>
                                <div className="flex items-center gap-4 text-sm text-gray-600 mb-4">
                                    <span className="flex items-center gap-1"><Clock size={16} /> {quiz.time_per_question} сек</span>
                                </div>
                                <button onClick={() => handleCreateRoom(quiz.id)}
                                    className="w-full bg-indigo-50 text-indigo-600 py-2 rounded-lg font-semibold hover:bg-indigo-100 transition flex items-center justify-center gap-2">
                                    <Play size={16} /> Создать комнату
                                </button>
                            </div>
                        ))}
                    </div>
                )}
            </main>
        </div>
    );
};

export default OrganizerDashboard;