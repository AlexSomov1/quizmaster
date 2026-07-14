import React, { useState } from 'react';
import { API_URL } from '../../config/constants';

const CreateQuizScreen = ({ onSave, onCancel }) => {
    const [quizData, setQuizData] = useState({
        title: '', description: '', category: 'Технологии', timePerQuestion: 15
    });
    const [questions, setQuestions] = useState([
        { id: 1, type: 'single', text: '', options: ['', ''], correct: 0 }
    ]);
    const [saving, setSaving] = useState(false);

    const addQuestion = () => {
        setQuestions([...questions, { id: Date.now(), type: 'single', text: '', options: ['', ''], correct: 0 }]);
    };

    const handleSave = async () => {
        setSaving(true);
        try {
            const token = localStorage.getItem('token');
            const quizRes = await fetch(`${API_URL}/quizzes`, {
                method: 'POST',
                headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
                body: JSON.stringify(quizData)
            });
            const createdQuiz = await quizRes.json();
            const quizId = createdQuiz.quiz.id;

            for (const q of questions) {
                await fetch(`${API_URL}/quizzes/${quizId}/questions`, {
                    method: 'POST',
                    headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        questionText: q.text, questionType: q.type,
                        options: q.options, correctAnswer: [q.options[q.correct]],
                        orderIndex: questions.indexOf(q)
                    })
                });
            }
            onSave();
        } catch (err) {
            console.error('Ошибка сохранения:', err);
            alert('Ошибка при сохранении квиза');
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="min-h-screen bg-gray-50 p-6">
            <div className="max-w-3xl mx-auto bg-white p-6 rounded-2xl shadow-lg">
                <h2 className="text-2xl font-bold mb-6">Настройка нового квиза</h2>
                <div className="space-y-4 mb-8">
                    <input type="text" placeholder="Название квиза" className="w-full p-3 border rounded-lg"
                        value={quizData.title} onChange={(e) => setQuizData({ ...quizData, title: e.target.value })} />
                    <textarea placeholder="Описание" className="w-full p-3 border rounded-lg"
                        value={quizData.description} onChange={(e) => setQuizData({ ...quizData, description: e.target.value })} />
                    <div className="grid grid-cols-2 gap-4">
                        <select className="p-3 border rounded-lg" value={quizData.category}
                            onChange={(e) => setQuizData({ ...quizData, category: e.target.value })}>
                            <option>Технологии</option><option>Наука</option><option>Кино</option><option>Музыка</option>
                        </select>
                        <input type="number" placeholder="Время на вопрос (сек)" className="p-3 border rounded-lg"
                            value={quizData.timePerQuestion} onChange={(e) => setQuizData({ ...quizData, timePerQuestion: parseInt(e.target.value) })} />
                    </div>
                </div>
                <h3 className="font-semibold text-lg mb-4">Вопросы</h3>
                {questions.map((q, idx) => (
                    <div key={q.id} className="border p-4 rounded-xl mb-4 bg-gray-50">
                        <div className="flex gap-2 mb-3">
                            <select className="p-2 border rounded text-sm" value={q.type}
                                onChange={(e) => { const newQ = [...questions]; newQ[idx].type = e.target.value; setQuestions(newQ); }}>
                                <option value="single">Одиночный выбор</option>
                                <option value="multiple">Множественный выбор</option>
                            </select>
                        </div>
                        <input type="text" placeholder="Текст вопроса" className="w-full p-2 border rounded mb-2"
                            value={q.text} onChange={(e) => { const newQ = [...questions]; newQ[idx].text = e.target.value; setQuestions(newQ); }} />
                        {q.options.map((opt, optIdx) => (
                            <div key={optIdx} className="flex items-center gap-2 mb-2">
                                <input type={q.type === 'single' ? 'radio' : 'checkbox'} name={`q-${q.id}`}
                                    checked={q.correct === optIdx} onChange={() => { const newQ = [...questions]; newQ[idx].correct = optIdx; setQuestions(newQ); }}
                                    className="w-4 h-4" />
                                <input type="text" placeholder={`Вариант ${optIdx + 1}`} className="flex-1 p-2 border rounded text-sm"
                                    value={opt} onChange={(e) => { const newQ = [...questions]; newQ[idx].options[optIdx] = e.target.value; setQuestions(newQ); }} />
                            </div>
                        ))}
                    </div>
                ))}
                <button onClick={addQuestion} className="w-full py-3 border-2 border-dashed border-indigo-300 text-indigo-600 rounded-xl font-semibold hover:bg-indigo-50 transition mb-4">
                    + Добавить вопрос
                </button>
                <div className="flex gap-4">
                    <button onClick={onCancel} className="flex-1 py-3 border border-gray-300 rounded-lg font-semibold">Отмена</button>
                    <button onClick={handleSave} disabled={saving} className="flex-1 py-3 bg-indigo-600 text-white rounded-lg font-semibold hover:bg-indigo-700 disabled:opacity-50">
                        {saving ? 'Сохранение...' : 'Сохранить квиз'}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default CreateQuizScreen;