import React, { useState, useEffect, useRef } from 'react';
import { Clock, CheckCircle, AlertCircle } from 'lucide-react';
import { socket } from '../../config/constants';

const ActiveQuizParticipant = ({ roomCode, username, userId, onAnswer, onFinish }) => {
    const [currentQuestion, setCurrentQuestion] = useState(null);
    const [selectedAnswer, setSelectedAnswer] = useState(null);
    const [timeLeft, setTimeLeft] = useState(0);
    const [answered, setAnswered] = useState(false);
    const [timeExpired, setTimeExpired] = useState(false);
    const [quizFinished, setQuizFinished] = useState(false);
    const [myResults, setMyResults] = useState(null);

    const timerIntervalRef = useRef(null);

    const currentUserId = userId || localStorage.getItem('currentUserId') || Date.now().toString();
    const currentUsername = username || localStorage.getItem('currentUsername') || 'Игрок';

    useEffect(() => {
        const handleNewQuestion = (data) => {
            const { questionData, timeLimit, endTime } = data;

            setCurrentQuestion(questionData);
            setSelectedAnswer(null);
            setAnswered(false);
            setTimeExpired(false);

            if (timerIntervalRef.current) {
                clearInterval(timerIntervalRef.current);
                timerIntervalRef.current = null;
            }

            const calculateTimeLeft = () => {
                const remaining = Math.max(0, Math.floor((endTime - Date.now()) / 1000));
                setTimeLeft(remaining);
                return remaining;
            };

            calculateTimeLeft();

            timerIntervalRef.current = setInterval(() => {
                const remaining = calculateTimeLeft();
                if (remaining <= 0) {
                    clearInterval(timerIntervalRef.current);
                    timerIntervalRef.current = null;
                }
            }, 1000);
        };

        const handleTimeExpired = () => {
            setTimeLeft(0);
            setTimeExpired(true);
            setAnswered(true);
            if (timerIntervalRef.current) {
                clearInterval(timerIntervalRef.current);
                timerIntervalRef.current = null;
            }
        };

        const handleQuizFinished = (data) => {
            console.log('🏁 Квиз завершён!');
            console.log('Результаты:', data.results);

            const myResult = data.results.find(r => r.userId === currentUserId);
            console.log('Мои результаты:', myResult);

            setMyResults(myResult || { score: 0, answers: [] });
            setQuizFinished(true);

            if (timerIntervalRef.current) {
                clearInterval(timerIntervalRef.current);
                timerIntervalRef.current = null;
            }
        };

        socket.on('new_question', handleNewQuestion);
        socket.on('time_expired', handleTimeExpired);
        socket.on('quiz_finished', handleQuizFinished);

        return () => {
            socket.off('new_question', handleNewQuestion);
            socket.off('time_expired', handleTimeExpired);
            socket.off('quiz_finished', handleQuizFinished);
            if (timerIntervalRef.current) {
                clearInterval(timerIntervalRef.current);
            }
        };
    }, [currentUserId]);

    const handleSubmitAnswer = () => {
        if (selectedAnswer === null || answered) return;

        const answerText = currentQuestion.options[selectedAnswer];

        socket.emit('submit_answer', {
            roomCode,
            userId: currentUserId,
            username: currentUsername,
            questionId: currentQuestion?.id || 1,
            answer: answerText,
            timeSpent: 15 - timeLeft
        });
        setAnswered(true);
        onAnswer();
    };

    // Экран результатов для участника
    if (quizFinished) {
        return (
            <div className="min-h-screen bg-gradient-to-br from-indigo-600 to-purple-700 flex items-center justify-center p-4">
                <div className="bg-white p-8 rounded-3xl shadow-2xl w-full max-w-md">
                    <div className="text-center mb-6">
                        <div className="inline-flex items-center justify-center w-20 h-20 bg-gradient-to-br from-yellow-400 to-yellow-600 rounded-full mb-4 shadow-lg shadow-yellow-500/50">
                            <span className="text-4xl">🏆</span>
                        </div>
                        <h2 className="text-3xl font-bold text-gray-800 mb-2">Квиз завершён!</h2>
                        <p className="text-gray-500">Ваши результаты:</p>
                    </div>

                    <div className="bg-gradient-to-r from-indigo-50 to-purple-50 p-6 rounded-2xl mb-6">
                        <div className="text-center">
                            <p className="text-gray-600 text-sm mb-1">Ваш счёт</p>
                            <p className="text-5xl font-bold text-indigo-600 mb-2">{myResults?.score || 0}</p>
                            <p className="text-gray-600">баллов</p>
                        </div>
                    </div>

                    <div className="space-y-3 mb-6">
                        <h3 className="font-bold text-gray-700">Ваши ответы:</h3>
                        {myResults?.answers?.map((ans, idx) => (
                            <div key={idx} className={`p-3 rounded-lg ${ans.isCorrect ? 'bg-green-100' : 'bg-red-100'}`}>
                                <div className="flex justify-between items-center">
                                    <span className="text-sm font-semibold">Вопрос {idx + 1}</span>
                                    <span className={`text-sm font-bold ${ans.isCorrect ? 'text-green-700' : 'text-red-700'}`}>
                                        {ans.isCorrect ? '✓ Правильно' : '✗ Неправильно'}
                                    </span>
                                </div>
                                <p className="text-xs text-gray-600 mt-1">Время: {ans.timeSpent}с</p>
                            </div>
                        ))}
                    </div>

                    <button
                        onClick={onFinish}
                        className="w-full bg-gradient-to-r from-purple-600 to-pink-600 text-white py-4 rounded-xl font-bold text-lg hover:from-purple-700 hover:to-pink-700 transition-all shadow-lg shadow-purple-500/50"
                    >
                        Войти в другую комнату
                    </button>
                </div>
            </div>
        );
    }

    if (!currentQuestion) {
        return (
            <div className="min-h-screen bg-indigo-50 flex items-center justify-center p-4">
                <div className="text-center">
                    <Clock size={64} className="mx-auto text-indigo-600 mb-4 animate-pulse" />
                    <h2 className="text-2xl font-bold text-gray-700">Ожидание вопроса...</h2>
                    <p className="text-gray-500 mt-2">Организатор скоро запустит вопрос</p>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-indigo-50 p-4 flex flex-col">
            <div className="bg-white p-4 rounded-xl shadow-sm mb-4 flex justify-between items-center">
                <span className="font-bold text-gray-600">Вопрос</span>
                <span className={`px-3 py-1 rounded-full font-mono font-bold ${timeLeft <= 5 ? 'bg-red-100 text-red-600' : 'bg-green-100 text-green-600'
                    }`}>
                    00:{timeLeft.toString().padStart(2, '0')}
                </span>
            </div>

            {timeExpired && (
                <div className="bg-red-100 border-2 border-red-300 p-4 rounded-xl mb-4 flex items-center gap-3 animate-pulse">
                    <AlertCircle size={32} className="text-red-600 flex-shrink-0" />
                    <div>
                        <h3 className="font-bold text-red-800 text-lg">Время вышло!</h3>
                        <p className="text-red-600 text-sm">Вы не успели ответить на этот вопрос</p>
                    </div>
                </div>
            )}

            {answered && !timeExpired && (
                <div className="bg-green-100 border-2 border-green-300 p-4 rounded-xl mb-4 flex items-center gap-3">
                    <CheckCircle size={32} className="text-green-600 flex-shrink-0" />
                    <div>
                        <h3 className="font-bold text-green-800 text-lg">Ответ отправлен!</h3>
                        <p className="text-green-600 text-sm">Ожидайте следующий вопрос</p>
                    </div>
                </div>
            )}

            <div className="flex-1 flex flex-col justify-center max-w-2xl mx-auto w-full">
                <h3 className="text-2xl font-bold text-center mb-8">{currentQuestion.text}</h3>
                <div className="space-y-3">
                    {currentQuestion.options.map((opt, i) => (
                        <button
                            key={i}
                            onClick={() => !answered && setSelectedAnswer(i)}
                            disabled={answered}
                            className={`w-full p-5 rounded-xl text-left font-semibold text-lg shadow-sm border-2 transition flex justify-between items-center
                ${selectedAnswer === i ? 'border-indigo-500 bg-indigo-50' : 'border-transparent bg-white hover:border-indigo-300'}
                ${answered ? 'opacity-50 cursor-not-allowed' : ''}
                ${timeExpired && selectedAnswer !== i ? 'opacity-30' : ''}
              `}
                        >
                            {opt}
                            {selectedAnswer === i && !timeExpired && <CheckCircle size={20} className="text-indigo-600" />}
                        </button>
                    ))}
                </div>

                {!answered && (
                    <button
                        onClick={handleSubmitAnswer}
                        disabled={selectedAnswer === null}
                        className="mt-6 w-full bg-indigo-600 text-white py-4 rounded-xl font-bold text-lg hover:bg-indigo-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        Отправить ответ
                    </button>
                )}
            </div>
        </div>
    );
};

export default ActiveQuizParticipant;