// ce fichier contient le composant EditQuiz qui permet de modifier un quiz existant.
import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import axios from "axios";
import "../App.css";

function EditQuiz() {
  const { quizId } = useParams();
  const navigate = useNavigate();

  const [quizData, setQuizData] = useState({
    title: "",
    description: "",
    category: "Autre",
    duration_minutes: 30,
    questions: [],
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    loadQuiz();
  }, [quizId]);

  const loadQuiz = async () => {
    try {
      const token = localStorage.getItem("token");
      const response = await axios.get(
        `http://172.30.40.76:5000/api/quizzes/${quizId}`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      const quiz = response.data;

      console.log("=== QUIZ CHARGÉ ===");
      console.log("Quiz brut:", quiz);

      // IMPORTANT : S'assurer que is_correct est un booléen
      const formattedQuestions = quiz.questions.map((q) => {
        console.log(`Question: ${q.question_text}`);

        const formattedAnswers = q.answers.map((a) => {
          const isCorrect = Boolean(a.is_correct); // Convertir en booléen
          console.log(
            `  Réponse: ${a.answer_text}, is_correct RAW: ${a.is_correct}, is_correct BOOL: ${isCorrect}`
          );

          return {
            answer_text: a.answer_text,
            is_correct: isCorrect,
          };
        });

        return {
          question_text: q.question_text,
          question_type: q.question_type,
          points: q.points,
          answers: formattedAnswers,
        };
      });

      setQuizData({
        title: quiz.title,
        description: quiz.description || "",
        category: quiz.category || "Autre",
        duration_minutes: quiz.duration_minutes,
        questions: formattedQuestions,
      });

      console.log("=== QUIZ FORMATÉ ===");
      console.log("Questions formatées:", formattedQuestions);

      setLoading(false);
    } catch (error) {
      console.error("Erreur:", error);
      setError("Erreur lors du chargement du quiz");
      setLoading(false);
    }
  };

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

  const removeQuestion = (questionIndex) => {
    const newQuestions = quizData.questions.filter(
      (_, index) => index !== questionIndex
    );
    setQuizData({ ...quizData, questions: newQuestions });
  };

  const updateQuestion = (questionIndex, field, value) => {
    const newQuestions = [...quizData.questions];
    newQuestions[questionIndex][field] = value;
    setQuizData({ ...quizData, questions: newQuestions });
  };

  const addAnswer = (questionIndex) => {
    const newQuestions = [...quizData.questions];
    newQuestions[questionIndex].answers.push({
      answer_text: "",
      is_correct: false,
    });
    setQuizData({ ...quizData, questions: newQuestions });
  };

  const removeAnswer = (questionIndex, answerIndex) => {
    const newQuestions = [...quizData.questions];
    newQuestions[questionIndex].answers = newQuestions[
      questionIndex
    ].answers.filter((_, index) => index !== answerIndex);
    setQuizData({ ...quizData, questions: newQuestions });
  };

 const updateAnswer = (questionIndex, answerIndex, field, value) => {
  const newQuestions = [...quizData.questions];
  
  // Si on modifie is_correct, s'assurer que c'est un booléen
  if (field === 'is_correct') {
    value = Boolean(value);
    console.log(`Update answer [Q${questionIndex+1}, A${answerIndex+1}] ${field} = ${value}`);
  }
  
  newQuestions[questionIndex].answers[answerIndex][field] = value;
  setQuizData({ ...quizData, questions: newQuestions });
};

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    console.log("=== DONNÉES ENVOYÉES ===");
    console.log("Quiz Data:", JSON.stringify(quizData, null, 2));
    console.log("Nombre de questions:", quizData.questions.length);
    quizData.questions.forEach((q, i) => {
      console.log(`Question ${i + 1}:`, q.question_text);
      console.log(`  Nombre de réponses:`, q.answers.length);
      q.answers.forEach((a, j) => {
        console.log(
          `  Réponse ${j + 1}:`,
          a.answer_text,
          "Correcte:",
          a.is_correct
        );
      });
    });
    if (quizData.questions.length === 0) {
      setError("Vous devez ajouter au moins une question");
      return;
    }

    for (let i = 0; i < quizData.questions.length; i++) {
      const question = quizData.questions[i];
      const hasCorrectAnswer = question.answers.some((a) => a.is_correct);
      if (!hasCorrectAnswer) {
        setError(`La question ${i + 1} doit avoir au moins une bonne réponse`);
        return;
      }
    }

    setSubmitting(true);

    try {
      const token = localStorage.getItem("token");
      await axios.put(`http://172.30.40.76:5000/api/quizzes/${quizId}`, quizData, {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      });

      alert("Quiz modifié avec succès ! 🎉");
      navigate("/");
    } catch (err) {
      setError(
        err.response?.data?.error || "Erreur lors de la modification du quiz"
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <div className="loading">Chargement du quiz...</div>;
  }

  return (
    <div className="dashboard-container">
      <header className="dashboard-header">
        <h1>✏️ Modifier le quiz</h1>
        <button onClick={() => navigate("/")} className="btn-secondary">
          ← Retour
        </button>
      </header>

      <div className="create-quiz-container">
        {error && <div className="error-message">{error}</div>}

        <form onSubmit={handleSubmit}>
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
              />
            </div>

            <div className="form-group">
              <label>Description</label>
              <textarea
                value={quizData.description}
                onChange={(e) =>
                  setQuizData({ ...quizData, description: e.target.value })
                }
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
                        updateQuestion(
                          qIndex,
                          "points",
                          parseInt(e.target.value)
                        )
                      }
                      min="1"
                      max="10"
                    />
                  </div>
                </div>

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

          <div className="form-actions">
            <button type="submit" disabled={submitting} className="btn-primary">
              {submitting
                ? "Modification en cours..."
                : "✅ Enregistrer les modifications"}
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
      </div>
    </div>
  );
}

export default EditQuiz;
