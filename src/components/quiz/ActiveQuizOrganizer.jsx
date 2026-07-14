import React, { useState, useEffect, useRef } from 'react';
import { socket, API_URL } from '../../config/constants';
import JoinRequestsPanel from '../organizer/JoinRequestsPanel';

const ActiveQuizOrganizer = ({ roomCode, quizId, onFinish, onExitToDashboard }) => {
    const [timeLeft, setTimeLeft] = useState(0);
    const [questionIndex, setQuestionIndex] = useState(0);
    const [participants, setParticipants] = useState([]);
    const [questions, setQuestions] = useState([]);
    const [currentQuestion, setCurrentQuestion] = useState(null);
    const [loading, setLoading] = useState(true);
    const [currentAnswers, setCurrentAnswers] = useState({});
    const [allAnswers, setAllAnswers] = useState({});
    const [scores, setScores] = useState({});
    const [joinRequests, setJoinRequests] = useState([]);

    const timerIntervalRef = useRef(null);
    const currentQuestionRef = useRef(null);

    useEffect(() => {
        const fetchQuestions = async () => {
            try {
                const token = localStorage.getItem('token');
                const res = await fetch(`${API_URL}/quizzes/rooms/${roomCode}/questions`, {
                    headers: { 'Authorization': `Bearer ${token}` }
                });
                if (!res.ok) return;
                const data = await res.json();
                console.log('📦 Загруженные вопросы из БД:', data.questions);
                setQuestions(data.questions || []);
            } catch (err) {
                console.error('Ошибка загрузки вопросов:', err);
            } finally {
                setLoading(false);
            }
        };
        fetchQuestions();

        const organizerId = localStorage.getItem('user') ? JSON.parse(localStorage.getItem('user')).id : null;
        socket.emit('organizer_create_room', { roomCode, organizerId });
    }, [roomCode]);

    useEffect(() => {
        const handleJoinRequest = (data) => {
            setJoinRequests(prev => [...prev, data]);
        };

        const handleUserJoined = (data) => {
            setParticipants(prev => {
                const exists = prev.find(p => p.userId === data.userId);
                if (exists) return prev;
                return [...prev, data];
            });
        };

        const handlePlayerAnswered = (data) => {
            console.log('✅ Ответ от:', data.username, 'вариант:', data.answer);
            setCurrentAnswers(prev => ({
                ...prev,
                [data.userId]: { username: data.username, answer: data.answer, timeSpent: data.timeSpent }
            }));
        };

        const handleNewQuestion = (data) => {
            const { endTime, questionData } = data;

            currentQuestionRef.current = questionData;
            setCurrentQuestion(questionData);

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
            if (timerIntervalRef.current) {
                clearInterval(timerIntervalRef.current);
                timerIntervalRef.current = null;
            }
        };

        socket.on('new_join_request', handleJoinRequest);
        socket.on('user_joined', handleUserJoined);
        socket.on('player_answered', handlePlayerAnswered);
        socket.on('new_question', handleNewQuestion);
        socket.on('time_expired', handleTimeExpired);

        return () => {
            socket.off('new_join_request', handleJoinRequest);
            socket.off('user_joined', handleUserJoined);
            socket.off('player_answered', handlePlayerAnswered);
            socket.off('new_question', handleNewQuestion);
            socket.off('time_expired', handleTimeExpired);
            if (timerIntervalRef.current) {
                clearInterval(timerIntervalRef.current);
            }
        };
    }, []);

    const handleAccept = (request) => {
        socket.emit('accept_participant', {
            roomCode,
            userId: request.userId,
            username: request.username,
            participantSocketId: request.socketId
        });
        setJoinRequests(prev => prev.filter(r => r.userId !== request.userId));
    };

    const handleReject = (request) => {
        socket.emit('reject_participant', {
            roomCode,
            userId: request.userId,
            participantSocketId: request.socketId
        });
        setJoinRequests(prev => prev.filter(r => r.userId !== request.userId));
    };

    const parseJson = (value) => {
        if (!value) return null;
        if (typeof value === 'string') {
            try { return JSON.parse(value); }
            catch (e) { return value; }
        }
        return value;
    };

    const checkAnswer = (answerText, question) => {
        console.log('🔍 Проверка ответа:');
        console.log('  answerText:', answerText);
        console.log('  question:', question);

        if (!question) {
            console.log('  ❌ Нет вопроса');
            return false;
        }

        let correctParsed = question.correct;
        console.log('  question.correct:', correctParsed);

        if (!correctParsed) {
            console.log('   Нет правильных ответов');
            return false;
        }

        if (typeof correctParsed === 'string') {
            try {
                correctParsed = JSON.parse(correctParsed);
                console.log('  ✅ Распаршен correct:', correctParsed);
            } catch (e) {
                console.log('  ❌ Ошибка парсинга:', e);
                return false;
            }
        }

        if (!Array.isArray(correctParsed)) {
            console.log('  ❌ correctParsed не массив');
            return false;
        }

        const isCorrect = correctParsed.includes(answerText);
        console.log('  Результат:', isCorrect ? '✅ ПРАВИЛЬНО' : '❌ НЕПРАВИЛЬНО');
        return isCorrect;
    };

    const handleStartQuestion = () => {
        if (!questions || questions.length === 0) {
            alert('Нет вопросов для показа!');
            return;
        }
        const question = questions[questionIndex];

        console.log('🚀 Запуск вопроса:', question.question_text);
        console.log('  raw correct_answer:', question.correct_answer);
        console.log('  raw options:', question.options);

        const parsedOptions = parseJson(question.options);
        const parsedCorrect = parseJson(question.correct_answer);

        console.log('  parsedOptions:', parsedOptions);
        console.log('  parsedCorrect:', parsedCorrect);

        socket.emit('start_question', {
            roomCode,
            questionData: {
                id: question.id,
                text: question.question_text,
                options: parsedOptions,
                correct: parsedCorrect
            },
            timeLimit: 15
        });
        setCurrentQuestion(question);
        currentQuestionRef.current = {
            id: question.id,
            text: question.question_text,
            options: parsedOptions,
            correct: parsedCorrect
        };
        setCurrentAnswers({});
    };

    const handleNextQuestion = () => {
        console.log('📊 Переход к следующему вопросу');
        console.log('Участники:', participants);
        console.log('Текущие ответы:', currentAnswers);
        console.log('Текущий вопрос из ref:', currentQuestionRef.current);

        const newAllAnswers = { ...allAnswers };
        const newScores = { ...scores };

        participants.forEach(p => {
            const answer = currentAnswers[p.userId];
            console.log(`\n👤 Проверка для ${p.username}:`);
            console.log('  answer:', answer);

            if (answer && currentQuestionRef.current) {
                const isCorrect = checkAnswer(answer.answer, currentQuestionRef.current);

                if (!newAllAnswers[p.userId]) newAllAnswers[p.userId] = [];
                newAllAnswers[p.userId].push({
                    questionId: currentQuestionRef.current.id,
                    answer: answer.answer,
                    timeSpent: answer.timeSpent,
                    isCorrect
                });

                if (isCorrect) {
                    const speedBonus = Math.max(0, 50 - answer.timeSpent * 3);
                    const points = 100 + speedBonus;
                    newScores[p.userId] = (newScores[p.userId] || 0) + points;
                    console.log(`  +${points} баллов (100 + ${speedBonus} бонус)`);
                    console.log(`  Новый счет: ${newScores[p.userId]}`);
                } else {
                    console.log(`  0 баллов (неправильный ответ)`);
                }
            } else {
                console.log('  ⚠️ Ответа нет или currentQuestion пустой');
            }
        });

        console.log('\n📊 Итоговые счета:', newScores);

        setAllAnswers(newAllAnswers);
        setScores(newScores);

        if (questionIndex < questions.length - 1) {
            setQuestionIndex(questionIndex + 1);
            setTimeLeft(0);
            setCurrentQuestion(null);
            setCurrentAnswers({});
        } else {
            const finalResults = participants.map(p => ({
                userId: p.userId,
                username: p.username,
                score: newScores[p.userId] || 0,
                answers: newAllAnswers[p.userId] || []
            }));

            console.log('🏆 Финальные результаты:', finalResults);
            localStorage.setItem(`quiz_results_${roomCode}`, JSON.stringify(finalResults));

            socket.emit('finish_quiz', {
                roomCode,
                results: finalResults
            });

            onFinish();
        }
    };

    if (loading) {
        return (
            <div className="min-h-screen bg-gray-900 text-white flex items-center justify-center">
                <div className="text-center">
                    <div className="animate-spin rounded-full h-16 w-16 border-t-2 border-b-2 border-indigo-500 mx-auto mb-4"></div>
                    <p className="text-xl">Загрузка вопросов...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gray-900 text-white p-6">
            <div className="max-w-6xl mx-auto">
                <div className="flex justify-between items-center mb-8">
                    <div className="flex items-center gap-4">
                        <div>
                            <h2 className="text-2xl font-bold">Комната: {roomCode}</h2>
                            <p className="text-gray-400">Участников: {participants.length}</p>
                            <p className="text-gray-400">Вопрос {questionIndex + 1} из {questions.length}</p>
                        </div>
                        <button
                            onClick={() => {
                                if (window.confirm('Вы уверены, что хотите выйти в кабинет? Квиз будет завершён для всех участников.')) {
                                    const finalResults = participants.map(p => ({
                                        userId: p.userId,
                                        username: p.username,
                                        score: scores[p.userId] || 0,
                                        answers: allAnswers[p.userId] || []
                                    }));
                                    socket.emit('finish_quiz', { roomCode, results: finalResults });
                                    onExitToDashboard();
                                }
                            }}
                            className="bg-red-600/20 text-red-400 px-4 py-2 rounded-lg font-semibold hover:bg-red-600/30 transition border border-red-600/30"
                        >
                            Выйти в кабинет
                        </button>
                    </div>
                    {currentQuestion && (
                        <div className={`text-3xl font-mono font-bold ${timeLeft <= 5 ? 'text-red-500' : 'text-green-400'}`}>
                            00:{timeLeft.toString().padStart(2, '0')}
                        </div>
                    )}
                </div>

                <JoinRequestsPanel
                    requests={joinRequests}
                    onAccept={handleAccept}
                    onReject={handleReject}
                />

                {participants.length > 0 && currentQuestion && (
                    <div className="bg-gray-800 p-6 rounded-2xl mb-6">
                        <h3 className="text-xl font-bold mb-4">Участники ({participants.length})</h3>
                        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                            {participants.map((participant, idx) => {
                                const answer = currentAnswers[participant.userId];
                                return (
                                    <div key={idx} className={`p-3 rounded-lg ${answer ? 'bg-green-900' : 'bg-gray-700'}`}>
                                        <div className="font-semibold">{participant.username}</div>
                                        {answer ? (
                                            <div className="text-sm text-green-400 mt-1">✓ Ответил ({answer.timeSpent}с)</div>
                                        ) : (
                                            <div className="text-sm text-gray-400 mt-1">Ожидание...</div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                )}

                {currentQuestion ? (
                    <div className="bg-gray-800 p-8 rounded-2xl mb-6">
                        <h3 className="text-3xl font-bold mb-6">Вопрос {questionIndex + 1}</h3>
                        <p className="text-2xl mb-6">{currentQuestion.text}</p>
                        <div className="grid grid-cols-2 gap-4">
                            {currentQuestion.options.map((opt, i) => {
                                const answerCount = Object.values(currentAnswers).filter(a => a.answer === opt).length;
                                return (
                                    <div key={i} className="bg-gray-700 p-4 rounded-xl text-center text-xl font-semibold border-2 border-transparent hover:border-indigo-500 cursor-pointer">
                                        {opt}
                                        <span className="block text-sm text-gray-400 mt-1">{answerCount} ответов</span>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                ) : (
                    <div className="bg-gray-800 p-8 rounded-2xl mb-6 text-center">
                        <p className="text-xl text-gray-400">Нажмите "Запустить вопрос", чтобы начать</p>
                    </div>
                )}
                <div className="flex gap-4">
                    {!currentQuestion ? (
                        <button onClick={handleStartQuestion} className="flex-1 bg-blue-600 py-4 rounded-xl font-bold text-xl hover:bg-blue-700 transition">
                            Запустить вопрос
                        </button>
                    ) : (
                        <button onClick={handleNextQuestion} className="flex-1 bg-green-600 py-4 rounded-xl font-bold text-xl hover:bg-green-700 transition">
                            {questionIndex < questions.length - 1 ? 'Следующий вопрос' : 'Показать результаты'}
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
};

export default ActiveQuizOrganizer;