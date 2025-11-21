// Ce fichier gère les routes principales de l'application, la connexion/déconnexion, et le rendu conditionnel selon le rôle de l'utilisateur.
// Il utilise React Router pour la navigation entre les pages.
// gère la navigation entre les pages et l'état de connexion

import React, { useState, useEffect } from "react";
import {
  BrowserRouter as Router,
  Route,
  Routes,
  Navigate,
} from "react-router-dom";
import Login from "./components/Login";
import Register from "./components/Register";
import Dashboard from "./components/Dashboard";
import AdminDashboard from "./components/AdminDashboard";
import EditQuiz from "./components/EditQuiz";
import QuizTaker from "./components/QuizTaker";
import Results from "./components/Results";
import "./App.css";

function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Vérifier si l'utilisateur est déjà connecté au chargement
  useEffect(() => {
    const storedUser = localStorage.getItem("user");
    const storedToken = localStorage.getItem("token");

    if (storedUser && storedToken) {
      setUser(JSON.parse(storedUser));
    }

    setLoading(false);
  }, []);

  // Fonction appelée lors de la connexion
  const handleLogin = (userData, token) => {
    localStorage.setItem("user", JSON.stringify(userData));
    localStorage.setItem("token", token);
    setUser(userData);
  };

  // Fonction appelée lors de la déconnexion
  const handleLogout = () => {
    localStorage.removeItem("user");
    localStorage.removeItem("token");
    setUser(null);
  };

  // Afficher un écran de chargement pendant la vérification
  if (loading) {
    return (
      <div className="loading-screen">
        <div className="spinner"></div>
        <p>Chargement...</p>
      </div>
    );
  }

  return (
    <Router>
      <div className="App">
        <Routes>
          {/* Route de connexion */}
          <Route
            path="/login"
            element={
              !user ? (
                <Login onLogin={handleLogin} />
              ) : (
                <Navigate to="/" replace />
              )
            }
          />

          {/* Route d'inscription */}
          <Route
            path="/register"
            element={!user ? <Register /> : <Navigate to="/" replace />}
          />

          {/* Route du tableau de bord (différent selon le rôle) */}
          <Route
            path="/"
            element={
              user ? (
                user.role === "admin" ? (
                  <AdminDashboard user={user} onLogout={handleLogout} />
                ) : (
                  <Dashboard user={user} onLogout={handleLogout} />
                )
              ) : (
                <Navigate to="/login" replace />
              )
            }
          />

          {/* Route pour passer un quiz */}
          <Route
            path="/quiz/:quizId"
            element={
              user ? (
                <QuizTaker user={user} />
              ) : (
                <Navigate to="/login" replace />
              )
            }
          />

          {/* Route pour voir les résultats */}
          <Route
            path="/results/:attemptId"
            element={
              user ? <Results user={user} /> : <Navigate to="/login" replace />
            }
          />
          {/* Route d'édition de quiz */}
          <Route
            path="/edit-quiz/:quizId"
            element={
              user && user.role === "admin" ? (
                <EditQuiz />
              ) : (
                <Navigate to="/login" replace />
              )
            }
          />

          {/* Route par défaut - rediriger vers la page d'accueil */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </div>
    </Router>
  );
}

export default App;
