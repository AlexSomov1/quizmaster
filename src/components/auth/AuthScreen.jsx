import React, { useState } from 'react';
import { API_URL } from '../../config/constants';

const AuthScreen = ({ onLogin }) => {
    const [username, setUsername] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [isLogin, setIsLogin] = useState(true);

    const handleSubmit = async (e, role) => {
        e.preventDefault();
        setError('');

        try {
            const endpoint = isLogin ? '/auth/login' : '/auth/register';
            const body = isLogin
                ? { email, password }
                : { username, email, password, role };

            const res = await fetch(`${API_URL}${endpoint}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(body)
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.message);

            localStorage.setItem('token', data.token);
            localStorage.setItem('user', JSON.stringify(data.user));
            onLogin(data.user);
        } catch (err) {
            setError(err.message);
        }
    };

    return (
        <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
            <div className="bg-white p-8 rounded-2xl shadow-xl w-full max-w-md">
                <h1 className="text-3xl font-bold text-indigo-600 mb-2 text-center">QuizMaster</h1>
                <p className="text-gray-500 text-center mb-6">Создавайте и проходите квизы в реальном времени</p>
                {error && <div className="bg-red-100 text-red-700 p-3 rounded-lg mb-4">{error}</div>}
                <form className="space-y-4">
                    {!isLogin && (
                        <input type="text" placeholder="Имя пользователя" className="w-full p-3 border border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                            value={username} onChange={(e) => setUsername(e.target.value)} required />
                    )}
                    <input type="email" placeholder="Email" className="w-full p-3 border border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                        value={email} onChange={(e) => setEmail(e.target.value)} required />
                    <input type="password" placeholder="Пароль" className="w-full p-3 border border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                        value={password} onChange={(e) => setPassword(e.target.value)} required />
                    <div className="grid grid-cols-2 gap-4 pt-4">
                        <button onClick={(e) => handleSubmit(e, 'organizer')} className="bg-indigo-600 text-white p-3 rounded-lg font-semibold hover:bg-indigo-700 transition">
                            {isLogin ? 'Войти как Организатор' : 'Зарегистрироваться (Орг)'}
                        </button>
                        <button onClick={(e) => handleSubmit(e, 'participant')} className="bg-white text-indigo-600 border border-indigo-600 p-3 rounded-lg font-semibold hover:bg-indigo-50 transition">
                            {isLogin ? 'Войти как Участник' : 'Зарегистрироваться (Участник)'}
                        </button>
                    </div>
                </form>
                <div className="mt-6 text-center">
                    <button onClick={() => setIsLogin(!isLogin)} className="text-indigo-600 hover:underline text-sm">
                        {isLogin ? 'Нет аккаунта? Зарегистрироваться' : 'Уже есть аккаунт? Войти'}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default AuthScreen;