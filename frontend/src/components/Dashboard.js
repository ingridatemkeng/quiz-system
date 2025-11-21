// Ce composant affiche le tableau de bord avec les quiz disponibles et l'historique des tentatives
//Ce composant affiche la liste des quiz disponibles et l'historique des tentatives du participant.

import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { getQuizzes, getMyAttempts } from "../services/api";
import "../App.css";

function Dashboard({ user, onLogout }) {
  const [quizzes, setQuizzes] = useState([]);
  const [attempts, setAttempts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("quizzes");
  const [selectedCategory, setSelectedCategory] = useState("Toutes");
  const navigate = useNavigate();

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [quizzesRes, attemptsRes] = await Promise.all([
        getQuizzes(),
        getMyAttempts(),
      ]);
      setQuizzes(quizzesRes.data);
      setAttempts(attemptsRes.data);
    } catch (error) {
      console.error("Erreur lors du chargement:", error);
    } finally {
      setLoading(false);
    }
  };

  // Filtrer les quiz par catégorie
  const filteredQuizzes =
    selectedCategory === "Toutes"
      ? quizzes
      : quizzes.filter((q) => q.category === selectedCategory);

  const handleStartQuiz = (quizId) => {
    navigate(`/quiz/${quizId}`);
  };

  const handleViewResults = (attemptId) => {
    navigate(`/results/${attemptId}`);
  };

  if (loading) {
    return <div className="loading">Chargement...</div>;
  }

  return (
    <div className="dashboard-container">
      <header className="dashboard-header">
        <div>
          <h1>🎓 Tableau de bord</h1>
          <p>
            Bienvenue, <strong>{user.username}</strong> !
          </p>
        </div>
        <button onClick={onLogout} className="btn-secondary">
          Déconnexion
        </button>
      </header>

      <div className="tabs">
        <button
          className={activeTab === "quizzes" ? "tab-active" : "tab"}
          onClick={() => setActiveTab("quizzes")}
        >
          📝 Quiz disponibles
        </button>
        <button
          className={activeTab === "history" ? "tab-active" : "tab"}
          onClick={() => setActiveTab("history")}
        >
          📊 Mon historique
        </button>
      </div>

      {activeTab === "quizzes" && (
        <div className="content">
          <div className="content-header">
            <h2>Quiz disponibles</h2>

            {/* Filtre par catégorie */}
            <div className="category-filter">
              <label>📚 Catégorie :</label>
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="filter-select"
              >
                <option value="Toutes">Toutes les catégories</option>
                <option value="Mathématiques">📐 Mathématiques</option>
                <option value="Sciences">🔬 Sciences</option>
                <option value="Informatique">💻 Informatique</option>
                <option value="Histoire">📜 Histoire</option>
                <option value="Géographie">🌍 Géographie</option>
                <option value="Langues">🗣️ Langues</option>
                <option value="Culture Générale">🎭 Culture Générale</option>
                <option value="Sport">⚽ Sport</option>
                <option value="Arts">🎨 Arts</option>
                <option value="Autre">📌 Autre</option>
              </select>
            </div>
          </div>

          {/* Liste des quiz filtrés */}
          {filteredQuizzes.length === 0 ? (
            <p className="empty-state">
              Aucun quiz disponible dans cette catégorie.
            </p>
          ) : (
            <div className="quiz-grid">
              {filteredQuizzes.map((quiz) => (
                <div key={quiz.id} className="quiz-card">
                  <div className="quiz-category-badge">
                    {quiz.category || "Autre"}
                  </div>
                  <h3>{quiz.title}</h3>
                  <p className="quiz-description">{quiz.description}</p>
                  <div className="quiz-info">
                    <span>⏱️ {quiz.duration_minutes} minutes</span>
                    <span>❓ {quiz.question_count} questions</span>
                  </div>
                  <button
                    onClick={() => handleStartQuiz(quiz.id)}
                    className="btn-primary"
                  >
                    Commencer le quiz
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === "history" && (
        <div className="content">
          <h2>Mon historique</h2>
          {attempts.length === 0 ? (
            <p className="empty-state">
              Vous n'avez pas encore passé de quiz.
            </p>
          ) : (
            <div className="attempts-list">
              {attempts.map((attempt) => (
                <div key={attempt.id} className="attempt-card">
                  <div className="attempt-header">
                    <h3>{attempt.quiz_title}</h3>
                    <span
                      className={`badge ${
                        attempt.percentage >= 50
                          ? "badge-success"
                          : "badge-danger"
                      }`}
                    >
                      {attempt.percentage}%
                    </span>
                  </div>
                  <div className="attempt-info">
                    <p>
                      Score: {attempt.score}/{attempt.total_points}
                    </p>
                    <p>
                      Date:{" "}
                      {new Date(attempt.completed_at).toLocaleString("fr-FR")}
                    </p>
                  </div>
                  <button
                    onClick={() => handleViewResults(attempt.id)}
                    className="btn-secondary"
                  >
                    Voir les détails
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default Dashboard;