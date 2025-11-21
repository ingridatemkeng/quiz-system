// Ce composant permet à un admin de créer un nouveau quiz avec des questions et réponses

import React, { useState } from "react";
import { createQuiz } from "../services/api";
import "../App.css";

function CreateQuiz({ onQuizCreated }) {
  const [quizData, setQuizData] = useState({
    title: "",
    description: "",
    category: "Autre",
    duration_minutes: 30,
    questions: [],
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Ajouter une nouvelle question
  const addQuestion = () => {
    setQuizData({
      ...quizData,
      questions: [
        ...quizData.questions,
        {
          question_text: "",
          question_type: "multiple_choice",
          points: 1,
          answers: [
            { answer_text: "", is_correct: false },
            { answer_text: "", is_correct: false },
          ],
        },
      ],
    });
  };

  // Supprimer une question
  const removeQuestion = (questionIndex) => {
    const newQuestions = quizData.questions.filter(
      (_, index) => index !== questionIndex
    );
    setQuizData({ ...quizData, questions: newQuestions });
  };

  // Mettre à jour une question
  const updateQuestion = (questionIndex, field, value) => {
    const newQuestions = [...quizData.questions];
    newQuestions[questionIndex][field] = value;
    setQuizData({ ...quizData, questions: newQuestions });
  };

  // Ajouter une réponse à une question
  const addAnswer = (questionIndex) => {
    const newQuestions = [...quizData.questions];
    newQuestions[questionIndex].answers.push({
      answer_text: "",
      is_correct: false,
    });
    setQuizData({ ...quizData, questions: newQuestions });
  };

  // Supprimer une réponse
  const removeAnswer = (questionIndex, answerIndex) => {
    const newQuestions = [...quizData.questions];
    newQuestions[questionIndex].answers = newQuestions[
      questionIndex
    ].answers.filter((_, index) => index !== answerIndex);
    setQuizData({ ...quizData, questions: newQuestions });
  };

  // Mettre à jour une réponse
  const updateAnswer = (questionIndex, answerIndex, field, value) => {
    const newQuestions = [...quizData.questions];
    newQuestions[questionIndex].answers[answerIndex][field] = value;
    setQuizData({ ...quizData, questions: newQuestions });
  };

  // Soumettre le quiz
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    // Validation
    if (quizData.questions.length === 0) {
      setError("Vous devez ajouter au moins une question");
      return;
    }

    // Vérifier que chaque question a au moins une bonne réponse
    for (let i = 0; i < quizData.questions.length; i++) {
      const question = quizData.questions[i];
      const hasCorrectAnswer = question.answers.some((a) => a.is_correct);
      if (!hasCorrectAnswer) {
        setError(`La question ${i + 1} doit avoir au moins une bonne réponse`);
        return;
      }
    }

    setLoading(true);

    try {
      await createQuiz(quizData);
      alert("Quiz créé avec succès ! 🎉");
      onQuizCreated();
    } catch (err) {
      setError(
        err.response?.data?.error || "Erreur lors de la création du quiz"
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="create-quiz-container">
      <h2>➕ Créer un nouveau quiz</h2>

      {error && <div className="error-message">{error}</div>}

      <form onSubmit={handleSubmit}>
        {/* Informations du quiz */}
        <div className="form-section">
          <h3>Informations générales</h3>

          <div className="form-group">
            <label>Titre du quiz *</label>
            <input
              type="text"
              value={quizData.title}
              onChange={(e) =>
                setQuizData({ ...quizData, title: e.target.value })
              }
              required
              placeholder="Ex: Quiz de Python"
            />
          </div>

          <div className="form-group">
            <label>Description</label>
            <textarea
              value={quizData.description}
              onChange={(e) =>
                setQuizData({ ...quizData, description: e.target.value })
              }
              placeholder="Décrivez brièvement ce quiz..."
              rows="3"
            />
          </div>
          <div className="form-group">
            <label>Catégorie</label>
            <select
              value={quizData.category}
              onChange={(e) =>
                setQuizData({ ...quizData, category: e.target.value })
              }
              className="category-select"
            >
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
          <div className="form-group">
            <label>Durée (en minutes)</label>
            <input
              type="number"
              value={quizData.duration_minutes}
              onChange={(e) =>
                setQuizData({
                  ...quizData,
                  duration_minutes: parseInt(e.target.value),
                })
              }
              min="1"
              max="180"
            />
          </div>
        </div>

        {/* Questions */}
        <div className="form-section">
          <div className="section-header">
            <h3>Questions ({quizData.questions.length})</h3>
            <button
              type="button"
              onClick={addQuestion}
              className="btn-secondary"
            >
              ➕ Ajouter une question
            </button>
          </div>

          {quizData.questions.map((question, qIndex) => (
            <div key={qIndex} className="question-block">
              <div className="question-header">
                <h4>Question {qIndex + 1}</h4>
                <button
                  type="button"
                  onClick={() => removeQuestion(qIndex)}
                  className="btn-danger-small"
                >
                  🗑️
                </button>
              </div>

              <div className="form-group">
                <label>Texte de la question *</label>
                <textarea
                  value={question.question_text}
                  onChange={(e) =>
                    updateQuestion(qIndex, "question_text", e.target.value)
                  }
                  required
                  placeholder="Posez votre question..."
                  rows="2"
                />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Points</label>
                  <input
                    type="number"
                    value={question.points}
                    onChange={(e) =>
                      updateQuestion(qIndex, "points", parseInt(e.target.value))
                    }
                    min="1"
                    max="10"
                  />
                </div>
              </div>

              {/* Réponses */}
              <div className="answers-section">
                <div className="section-header-small">
                  <label>Réponses possibles</label>
                  <button
                    type="button"
                    onClick={() => addAnswer(qIndex)}
                    className="btn-small"
                  >
                    ➕ Ajouter une réponse
                  </button>
                </div>

                {question.answers.map((answer, aIndex) => (
                  <div key={aIndex} className="answer-row">
                    <input
                      type="text"
                      value={answer.answer_text}
                      onChange={(e) =>
                        updateAnswer(
                          qIndex,
                          aIndex,
                          "answer_text",
                          e.target.value
                        )
                      }
                      placeholder={`Réponse ${aIndex + 1}`}
                      required
                    />
                    <label className="checkbox-label">
                      <input
                        type="checkbox"
                        checked={answer.is_correct}
                        onChange={(e) =>
                          updateAnswer(
                            qIndex,
                            aIndex,
                            "is_correct",
                            e.target.checked
                          )
                        }
                      />
                      Correcte
                    </label>
                    {question.answers.length > 2 && (
                      <button
                        type="button"
                        onClick={() => removeAnswer(qIndex, aIndex)}
                        className="btn-danger-small"
                      >
                        ❌
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* Bouton de soumission */}
        <div className="form-actions">
          <button type="submit" disabled={loading} className="btn-primary">
            {loading ? "Création en cours..." : "✅ Créer le quiz"}
          </button>
        </div>
      </form>
    </div>
  );
}

export default CreateQuiz; 
