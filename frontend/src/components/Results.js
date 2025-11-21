// Ce composant affiche les résultats détaillés d'une tentative de quiz, y compris le score, les bonnes/mauvaises réponses, et un récapitulatif question par question.
// Il récupère les données via l'API et gère l'affichage conditionnel selon le chargement et les erreurs.
// Ce composant affiche les résultats détaillés après avoir passé un quiz, avec un récapitulatif et la correction de chaque question

import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getResults } from '../services/api';
import '../App.css';

function Results() {
  const { attemptId } = useParams();
  const navigate = useNavigate();
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadResults();
  }, [attemptId]);

  const loadResults = async () => {
    try {
      const response = await getResults(attemptId);
      setResults(response.data);
    } catch (error) {
      alert('Erreur lors du chargement des résultats');
      navigate('/');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="loading">Chargement des résultats...</div>;
  }

  if (!results) {
    return <div className="error">Résultats introuvables</div>;
  }

  const { attempt, answers } = results;
  const correctCount = answers.filter(a => a.is_correct).length;
  const incorrectCount = answers.length - correctCount;

  return (
    <div className="results-container">
      <div className="results-header">
        <h1>📊 Résultats du Quiz</h1>
        <h2>{attempt.quiz_title}</h2>
      </div>

      <div className="results-summary">
        <div className="score-card">
          <div className="score-main">
            <div className="score-number">{attempt.percentage}%</div>
            <div className="score-label">Score final</div>
          </div>
          <div className="score-details">
            <div className="score-item">
              <span className="score-value">{attempt.score}</span>
              <span className="score-label">Points obtenus</span>
            </div>
            <div className="score-item">
              <span className="score-value">{attempt.total_points}</span>
              <span className="score-label">Points totaux</span>
            </div>
          </div>
        </div>

        <div className="stats-grid">
          <div className="stat-card stat-success">
            <div className="stat-icon">✅</div>
            <div className="stat-value">{correctCount}</div>
            <div className="stat-label">Bonnes réponses</div>
          </div>
          <div className="stat-card stat-error">
            <div className="stat-icon">❌</div>
            <div className="stat-value">{incorrectCount}</div>
            <div className="stat-label">Mauvaises réponses</div>
          </div>
          <div className="stat-card">
            <div className="stat-icon">📝</div>
            <div className="stat-value">{answers.length}</div>
            <div className="stat-label">Total questions</div>
          </div>
        </div>
      </div>

      <div className="results-details">
        <h3>Détails des réponses</h3>
        
        {answers.map((answer, index) => (
          <div
            key={index}
            className={`answer-review ${answer.is_correct ? 'correct' : 'incorrect'}`}
          >
            <div className="review-header">
              <span className="review-number">Question {index + 1}</span>
              <span className={`review-badge ${answer.is_correct ? 'badge-success' : 'badge-danger'}`}>
                {answer.is_correct ? '✅ Correct' : '❌ Incorrect'}
              </span>
            </div>

            <div className="review-question">
              <strong>{answer.question_text}</strong>
            </div>

            <div className="review-answers">
              <div className="review-answer">
                <span className="answer-label">Votre réponse:</span>
                <span className={answer.is_correct ? 'answer-correct' : 'answer-wrong'}>
                  {answer.your_answer}
                </span>
              </div>

              {!answer.is_correct && (
                <div className="review-answer">
                  <span className="answer-label">Bonne réponse:</span>
                  <span className="answer-correct">{answer.correct_answer}</span>
                </div>
              )}
            </div>

            <div className="review-points">
              {answer.points_earned} / {answer.points_possible} point(s)
            </div>
          </div>
        ))}
      </div>

      <div className="results-actions">
        <button onClick={() => navigate('/')} className="btn-primary">
          Retour au tableau de bord
        </button>
      </div>
    </div>
  );
}

export default Results;