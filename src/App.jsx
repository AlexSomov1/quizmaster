import React, { useState, useEffect } from 'react';
import AuthScreen from './components/auth/AuthScreen';
import OrganizerDashboard from './components/organizer/OrganizerDashboard';
import CreateQuizScreen from './components/organizer/CreateQuizScreen';
import JoinQuizScreen from './components/participant/JoinQuizScreen';
import ActiveQuizOrganizer from './components/quiz/ActiveQuizOrganizer';
import ActiveQuizParticipant from './components/quiz/ActiveQuizParticipant';
import LeaderboardScreen from './components/common/LeaderboardScreen';

export default function QuizApp() {
  const [view, setView] = useState('auth');
  const [user, setUser] = useState(null);
  const [roomData, setRoomData] = useState(null);
  const [quizId, setQuizId] = useState(null);

  useEffect(() => {
    const savedUser = localStorage.getItem('user');
    if (savedUser) {
      const userData = JSON.parse(savedUser);
      setUser(userData);
      setView(userData.role === 'organizer' ? 'organizer-dashboard' : 'join-quiz');
    }
  }, []);

  const handleLogin = (userData) => {
    setUser(userData);
    setView(userData.role === 'organizer' ? 'organizer-dashboard' : 'join-quiz');
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
    setView('auth');
  };

  const handleCreateRoom = (code, id) => {
    setRoomData({ roomCode: code });
    setQuizId(id);
    setView('active-organizer');
  };

  // Участник после квиза попадает в меню входа в комнату
  const handleParticipantFinish = () => {
    localStorage.removeItem('currentUserId');
    localStorage.removeItem('currentUsername');
    localStorage.removeItem(`quiz_results_${roomData?.roomCode}`);
    setRoomData(null);
    setView('join-quiz');
  };

  // Организатор выходит в свой кабинет
  const handleOrganizerExit = () => {
    setRoomData(null);
    setQuizId(null);
    setView('organizer-dashboard');
  };

  switch (view) {
    case 'auth':
      return <AuthScreen onLogin={handleLogin} />;
    case 'organizer-dashboard':
      return <OrganizerDashboard user={user} onLogout={handleLogout}
        onCreateQuiz={() => setView('create-quiz')} onCreateRoom={handleCreateRoom} />;
    case 'create-quiz':
      return <CreateQuizScreen onSave={() => setView('organizer-dashboard')}
        onCancel={() => setView('organizer-dashboard')} />;
    case 'join-quiz':
      return <JoinQuizScreen onJoin={(data) => { setRoomData(data); setView('active-participant'); }} />;
    case 'active-organizer':
      return <ActiveQuizOrganizer
        roomCode={roomData?.roomCode}
        quizId={quizId}
        onFinish={() => setView('leaderboard')}
        onExitToDashboard={handleOrganizerExit}
      />;
    case 'active-participant':
      return <ActiveQuizParticipant
        roomCode={roomData?.roomCode}
        username={roomData?.username}
        userId={roomData?.userId}
        onAnswer={() => { }}
        onFinish={handleParticipantFinish}
      />;
    case 'leaderboard':
      return <LeaderboardScreen roomCode={roomData?.roomCode}
        onRestart={() => {
          localStorage.removeItem(`quiz_results_${roomData?.roomCode}`);
          setView('organizer-dashboard');
        }}
      />;
    default:
      return <AuthScreen onLogin={handleLogin} />;
  }
}