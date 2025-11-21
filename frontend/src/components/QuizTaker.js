// ce composant permet à un utilisateur de passer un quiz, de répondre aux questions, et de soumettre ses réponses.
// Il gère le chronomètre, l'état des réponses, et la soumission finale.
// Ce composant affiche les questions du quiz, gère les réponses de l'utilisateur et le compte à rebours

import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { startQuiz, submitQuiz } from "../services/api";
import "../App.css";

function QuizTaker({ user }) {
  const { quizId } = useParams();
  const navigate = useNavigate();

  const [quiz, setQuiz] = useState(null);
  const [attemptId, setAttemptId] = useState(null);
  const [answers, setAnswers] = useState({});
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [timeLeft, setTimeLeft] = useState(null);

  const [showTimeUpModal, setShowTimeUpModal] = useState(false);

  useEffect(() => {
    loadQuiz();
  }, [quizId]);

  // Décompte du temps
  useEffect(() => {
    if (timeLeft === null || timeLeft <= 0) return;

    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          // Temps écoulé - afficher le modal au lieu de soumettre directement
          setShowTimeUpModal(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [timeLeft]);

  const handleReturnToDashboard = () => {
    navigate("/");
  };

  const handleRestartQuiz = () => {
    // Recharger la page pour recommencer
    window.location.reload();
  };

  const handleTimeUpSubmit = async () => {
    setShowTimeUpModal(false);

    // Soumettre avec les réponses actuelles
    try {
      const formattedAnswers = Object.keys(answers).map((questionId) => ({
        question_id: parseInt(questionId),
        answer_id: answers[questionId],
      }));

      const response = await submitQuiz(attemptId, formattedAnswers);

      alert(
        `Temps écoulé ! Score: ${response.data.score}/${response.data.total_points} (${response.data.percentage}%)`
      );
      navigate(`/results/${attemptId}`);
    } catch (error) {
      alert("Erreur lors de la soumission du quiz");
      console.error(error);
    }
  };

  const loadQuiz = async () => {
    try {
      const response = await startQuiz(quizId);
      setQuiz(response.data.quiz);
      setAttemptId(response.data.attempt_id);
      setTimeLeft(response.data.quiz.duration_minutes * 60); // Convertir en secondes
    } catch (error) {
      alert("Erreur lors du chargement du quiz");
      navigate("/");
    } finally {
      setLoading(false);
    }
  };

  const handleAnswerSelect = (questionId, answerId) => {
    setAnswers({
      ...answers,
      [questionId]: answerId,
    });
  };

  const handleSubmit = async (e) => {
    if (e) e.preventDefault();

    // Vérifier que toutes les questions ont une réponse
    const unansweredQuestions = quiz.questions.filter((q) => !answers[q.id]);

    if (unansweredQuestions.length > 0 && timeLeft > 0) {
      if (
        !window.confirm(
          `Il reste ${unansweredQuestions.length} question(s) sans réponse. Voulez-vous vraiment soumettre ?`
        )
      ) {
        return;
      }
    }

    setSubmitting(true);

    try {
      // Formater les réponses pour l'API
      const formattedAnswers = Object.keys(answers).map((questionId) => ({
        question_id: parseInt(questionId),
        answer_id: answers[questionId],
      }));

      const response = await submitQuiz(attemptId, formattedAnswers);

      alert(
        `Quiz terminé ! Score: ${response.data.score}/${response.data.total_points} (${response.data.percentage}%)`
      );
      navigate(`/results/${attemptId}`);
    } catch (error) {
      alert("Erreur lors de la soumission du quiz");
      console.error(error);
    } finally {
      setSubmitting(false);
    }
  };

  // Formater le temps restant
  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  if (loading) {
    return <div className="loading">Chargement du quiz...</div>;
  }

  if (!quiz) {
    return <div className="error">Quiz introuvable</div>;
  }

  const progress = (Object.keys(answers).length / quiz.questions.length) * 100;

  return (
    <div className="quiz-taker-container">
      <div className="quiz-header">
        <div>
          <h1>{quiz.title}</h1>
          <p>{quiz.description}</p>
        </div>
        <div className={`timer ${timeLeft < 60 ? "timer-warning" : ""}`}>
          ⏱️ {formatTime(timeLeft)}
        </div>
      </div>

      <div className="progress-bar">
        <div className="progress-fill" style={{ width: `${progress}%` }}></div>
      </div>
      <p className="progress-text">
        {Object.keys(answers).length} / {quiz.questions.length} questions
        répondues
      </p>

      <form onSubmit={handleSubmit}>
        {quiz.questions.map((question, index) => (
          <div key={question.id} className="question-card">
            <div className="question-number">Question {index + 1}</div>
            <h3>{question.question_text}</h3>
            <p className="question-points">{question.points} point(s)</p>

            <div className="answers-list">
              {question.answers.map((answer) => (
                <label
                  key={answer.id}
                  className={`answer-option ${
                    answers[question.id] === answer.id ? "selected" : ""
                  }`}
                >
                  <input
                    type="radio"
                    name={`question-${question.id}`}
                    value={answer.id}
                    checked={answers[question.id] === answer.id}
                    onChange={() => handleAnswerSelect(question.id, answer.id)}
                  />
                  <span>{answer.answer_text}</span>
                </label>
              ))}
            </div>
          </div>
        ))}

        <div className="submit-section">
          <button
            type="submit"
            disabled={submitting || Object.keys(answers).length === 0}
            className="btn-primary btn-large"
          >
            {submitting ? "Soumission..." : "✅ Soumettre le quiz"}
          </button>
          <button
            type="button"
            onClick={() => navigate("/")}
            className="btn-secondary"
          >
            Annuler
          </button>
        </div>
      </form>

      {/* Modal de temps écoulé */}
      {showTimeUpModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h2>⏰ Temps écoulé !</h2>
            <p>Le temps imparti pour ce quiz est terminé.</p>
            <p>
              Vous avez répondu à {Object.keys(answers).length} question(s) sur{" "}
              {quiz.questions.length}.
            </p>

            <div className="modal-actions">
              <button onClick={handleTimeUpSubmit} className="btn-primary">
                📊 Voir mes résultats
              </button>
              <button onClick={handleRestartQuiz} className="btn-secondary">
                🔄 Recommencer
              </button>
              <button
                onClick={handleReturnToDashboard}
                className="btn-secondary"
              >
                🏠 Tableau de bord
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default QuizTaker;
