import { io } from 'socket.io-client';

export const socket = io('http://localhost:3001');
export const API_URL = 'http://localhost:3001/api';