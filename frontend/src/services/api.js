// Ce fichier contient toutes les fonctions pour appeler notre API. Par exemple, login() envoie une requête à /api/login.

import axios from 'axios'; 

// URL de notre backend Flask
const API_URL = process.env.REACT_APP_API_URL 
  ? `${process.env.REACT_APP_API_URL}/api`
  : 'http://172.30.40.76:5000/api';


// Créer une instance axios avec la configuration de base
const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Ajouter automatiquement le token JWT à chaque requête
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// ========== FONCTIONS D'AUTHENTIFICATION ==========

export const register = (userData) => api.post('/register', userData);
export const login = (credentials) => api.post('/login', credentials);

// ========== FONCTIONS POUR LES QUIZ ==========

export const getQuizzes = () => api.get('/quizzes');
export const getQuiz = (id) => api.get(`/quizzes/${id}`);
export const createQuiz = (quizData) => api.post('/quizzes', quizData);
export const deleteQuiz = (id) => api.delete(`/quizzes/${id}`);

// ========== FONCTIONS POUR PASSER UN QUIZ ==========

export const startQuiz = (quizId) => api.post(`/quizzes/${quizId}/start`);
export const submitQuiz = (attemptId, answers) => api.post(`/attempts/${attemptId}/submit`, { answers });
export const getResults = (attemptId) => api.get(`/attempts/${attemptId}/results`);
export const getMyAttempts = () => api.get('/my-attempts');

export default api;