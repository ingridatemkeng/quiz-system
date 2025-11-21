// ce fichier contient le composant AdminDashboard qui permet aux administrateurs de gérer les quiz.
import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { getQuizzes, deleteQuiz } from "../services/api";
import CreateQuiz from "./CreateQuiz";
import "../App.css";

function AdminDashboard({ user, onLogout }) {
  const [quizzes, setQuizzes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    loadQuizzes();
  }, []);

  const loadQuizzes = async () => {
    try {
      const response = await getQuizzes();
      setQuizzes(response.data);
    } catch (error) {
      console.error("Erreur lors du chargement des quiz:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (quizId, quizTitle) => {
    if (
      window.confirm(
        `Êtes-vous sûr de vouloir supprimer le quiz "${quizTitle}" ?`
      )
    ) {
      try {
        await deleteQuiz(quizId);
        alert("Quiz supprimé avec succès !");
        loadQuizzes();
      } catch (error) {
        alert("Erreur lors de la suppression du quiz");
        console.error(error);
      }
    }
  };

  const handleEdit = (quiz) => {
    console.log("Navigation vers édition du quiz:", quiz.id);
    navigate(`/edit-quiz/${quiz.id}`);
  };

  const handleQuizCreated = () => {
    setShowCreateForm(false);
    loadQuizzes();
  };

  if (loading) {
    return <div className="loading">Chargement...</div>;
  }

  return (
    <div className="dashboard-container">
      <header className="dashboard-header">
        <div>
          <h1>👨‍💼 Tableau de bord Admin</h1>
          <p>
            Bienvenue, <strong>{user.username}</strong> !
          </p>
        </div>
        <button onClick={onLogout} className="btn-secondary">
          Déconnexion
        </button>
      </header>

      <div className="admin-actions">
        <button
          onClick={() => setShowCreateForm(!showCreateForm)}
          className="btn-primary"
        >
          {showCreateForm ? "❌ Annuler" : "➕ Créer un nouveau quiz"}
        </button>
      </div>

      {showCreateForm && (
        <div className="create-quiz-section">
          <CreateQuiz onQuizCreated={handleQuizCreated} />
        </div>
      )}

      <div className="content">
        <h2>📚 Mes quiz ({quizzes.length})</h2>

        {quizzes.length === 0 ? (
          <p className="empty-state">
            Aucun quiz créé pour le moment. Créez-en un !
          </p>
        ) : (
          <div className="quiz-grid">
            {quizzes.map((quiz) => (
              <div key={quiz.id} className="quiz-card admin-card">
                <div className="quiz-category-badge">
                  {quiz.category || "Autre"}
                </div>
                <h3>{quiz.title}</h3>
                <p className="quiz-description">{quiz.description}</p>
                <div className="quiz-info">
                  <span>⏱️ {quiz.duration_minutes} min</span>
                  <span>❓ {quiz.question_count} questions</span>
                </div>
                <div className="quiz-meta">
                  <small>
                    Créé le{" "}
                    {new Date(quiz.created_at).toLocaleDateString("fr-FR")}
                  </small>
                </div>
                <div className="admin-actions-card">
                  <button
                    onClick={() => navigate(`/quiz/${quiz.id}`)}
                    className="btn-secondary"
                  >
                    👁️ Voir
                  </button>
                  <button
                    onClick={() => handleEdit(quiz)}
                    className="btn-secondary"
                  >
                    ✏️ Éditer
                  </button>
                  <button
                    onClick={() => handleDelete(quiz.id, quiz.title)}
                    className="btn-danger"
                  >
                    🗑️ Supprimer
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default AdminDashboard;
