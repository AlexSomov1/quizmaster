import React, { useState, useEffect } from 'react';
import { Trophy } from 'lucide-react';

const LeaderboardScreen = ({ roomCode, onRestart }) => {
    const [results, setResults] = useState([]);

    useEffect(() => {
        const savedResults = localStorage.getItem(`quiz_results_${roomCode}`);
        if (savedResults) {
            const parsed = JSON.parse(savedResults);
            const sorted = parsed.sort((a, b) => b.score - a.score);
            const withPlaces = sorted.map((r, idx) => ({ ...r, place: idx + 1 }));
            setResults(withPlaces);
        }
    }, [roomCode]);

    return (
        <div className="min-h-screen bg-gradient-to-br from-indigo-600 to-purple-700 flex items-center justify-center p-4">
            <div className="bg-white p-8 rounded-3xl shadow-2xl w-full max-w-md">
                <div className="text-center mb-6">
                    <Trophy size={56} className="mx-auto text-yellow-500 mb-2" />
                    <h2 className="text-3xl font-bold text-gray-800">Итоги квиза</h2>
                    <p className="text-gray-500">Поздравляем победителей!</p>
                </div>

                {results.length === 0 ? (
                    <div className="text-center py-8 text-gray-500"><p>Нет данных о результатах</p></div>
                ) : (
                    <div className="space-y-3">
                        {results.map((user, i) => (
                            <div key={i} className={`flex items-center justify-between p-4 rounded-xl ${i === 0 ? 'bg-yellow-50 border-2 border-yellow-200' : 'bg-gray-50'}`}>
                                <div className="flex items-center gap-3">
                                    <span className={`w-8 h-8 flex items-center justify-center rounded-full font-bold ${i === 0 ? 'bg-yellow-400 text-white' : i === 1 ? 'bg-gray-400 text-white' : i === 2 ? 'bg-orange-400 text-white' : 'bg-gray-200 text-gray-600'}`}>
                                        {user.place}
                                    </span>
                                    <span className="font-semibold text-lg">{user.username}</span>
                                </div>
                                <span className="font-bold text-indigo-600">{user.score} б.</span>
                            </div>
                        ))}
                    </div>
                )}
                <button onClick={onRestart} className="w-full mt-8 bg-indigo-600 text-white py-3 rounded-xl font-bold hover:bg-indigo-700 transition">
                    Вернуться в кабинет
                </button>
            </div>
        </div>
    );
};

export default LeaderboardScreen;