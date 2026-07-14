import React from 'react';
import { UserCheck, UserX } from 'lucide-react';

const JoinRequestsPanel = ({ requests, onAccept, onReject }) => {
    if (requests.length === 0) return null;

    return (
        <div className="bg-yellow-50 border-2 border-yellow-200 p-6 rounded-2xl mb-6">
            <h3 className="text-xl font-bold text-yellow-800 mb-4">
                Запросы на подключение ({requests.length})
            </h3>
            <div className="space-y-3">
                {requests.map((request, idx) => (
                    <div key={idx} className="bg-white p-4 rounded-xl flex justify-between items-center shadow-sm">
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 bg-indigo-100 rounded-full flex items-center justify-center">
                                <span className="text-indigo-600 font-bold text-lg">
                                    {request.username ? request.username.charAt(0).toUpperCase() : '?'}
                                </span>
                            </div>
                            <div>
                                <p className="font-semibold text-lg text-gray-800">{request.username}</p>
                                <p className="text-sm text-gray-500">Хочет присоединиться к квизу</p>
                            </div>
                        </div>
                        <div className="flex gap-2">
                            <button
                                onClick={() => onAccept(request)}
                                className="bg-green-500 text-white px-4 py-2 rounded-lg font-semibold hover:bg-green-600 transition flex items-center gap-2"
                            >
                                <UserCheck size={18} />
                                Принять
                            </button>
                            <button
                                onClick={() => onReject(request)}
                                className="bg-red-500 text-white px-4 py-2 rounded-lg font-semibold hover:bg-red-600 transition flex items-center gap-2"
                            >
                                <UserX size={18} />
                                Отклонить
                            </button>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
};

export default JoinRequestsPanel;