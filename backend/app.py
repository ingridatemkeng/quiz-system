from flask import Flask, request, jsonify
from flask_cors import CORS
from flask_jwt_extended import JWTManager, create_access_token, jwt_required, get_jwt_identity
from config import Config
from models import db, User, Quiz, Question, Answer, QuizAttempt, UserAnswer
from datetime import datetime

# ========== INITIALISATION DE L'APPLICATION ==========
app = Flask(__name__)
app.config.from_object(Config)

# Configuration CORS (permet au frontend React de communiquer)
CORS(app, resources={
    r"/api/*": {
        "origins": Config.CORS_ORIGINS,
        "methods": ["GET", "POST", "PUT", "DELETE"],
        "allow_headers": ["Content-Type", "Authorization"]
    }
})

# Initialiser JWT (gestion des tokens de connexion)
jwt = JWTManager(app)

# Initialiser la base de données
db.init_app(app)

# Créer les tables si elles n'existent pas encore
with app.app_context():
    try:
        db.create_all()
        print("✅ Base de données connectée avec succès!")
    except Exception as e:
        print(f"❌ Erreur de connexion à la base de données: {e}")


# ========================================
# 🔐 ROUTES D'AUTHENTIFICATION
# ========================================

@app.route('/api/register', methods=['POST']) # ce endpoint permet d'enregistrer un nouvel utilisateur
def register():
    """Inscription d'un nouvel utilisateur"""
    try:
        data = request.get_json()
        
        if not data.get('username') or not data.get('password') or not data.get('email'):
            return jsonify({'error': 'Nom d\'utilisateur, mot de passe et email requis'}), 400
        
        if User.query.filter_by(username=data['username']).first():
            return jsonify({'error': 'Ce nom d\'utilisateur est déjà pris'}), 400
        
        if User.query.filter_by(email=data['email']).first():
            return jsonify({'error': 'Cet email est déjà utilisé'}), 400
        
        user = User(
            username=data['username'],
            email=data['email'],
            role=data.get('role', 'participant')
        )
        user.set_password(data['password'])
        
        db.session.add(user)
        db.session.commit()
        
        return jsonify({
            'message': 'Inscription réussie ! 🎉',
            'user': user.to_dict()
        }), 201
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500

# ce endpoint permet de connecter un utilisateur existant
@app.route('/api/login', methods=['POST'])
def login():
    """Connexion d'un utilisateur"""
    try:
        data = request.get_json()
        
        if not data.get('username') or not data.get('password'):
            return jsonify({'error': 'Nom d\'utilisateur et mot de passe requis'}), 400
        
        user = User.query.filter_by(username=data['username']).first()
        
        if not user or not user.check_password(data['password']):
            return jsonify({'error': 'Identifiants incorrects'}), 401
        
        # IMPORTANT : Convertir l'ID en string pour JWT
        access_token = create_access_token(identity=str(user.id))
        
        print(f"✅ Login réussi : user_id={user.id}, token créé")
        
        return jsonify({
            'message': 'Connexion réussie ! 👋',
            'access_token': access_token,
            'user': user.to_dict()
        }), 200
        
    except Exception as e:
        print(f"❌ Erreur login: {e}")
        return jsonify({'error': str(e)}), 500


# ========================================
# 📝 ROUTES POUR LES QUIZ
# ========================================
# ce endpoint permet d'obtenir tous les quiz disponibles
@app.route('/api/quizzes', methods=['GET'])
@jwt_required()
def get_quizzes():
    """Obtenir tous les quiz disponibles"""
    try:
        print("=== GET QUIZZES ===")
        current_user_id = get_jwt_identity()
        print(f"User ID: {current_user_id} (type: {type(current_user_id)})")
        
        # Convertir en entier si nécessaire
        if isinstance(current_user_id, str):
            current_user_id = int(current_user_id)
        
        quizzes = Quiz.query.all()
        print(f"✅ Nombre de quiz: {len(quizzes)}")
        
        return jsonify([quiz.to_dict() for quiz in quizzes]), 200
        
    except Exception as e:
        print(f"❌ Erreur get_quizzes: {e}")
        import traceback
        traceback.print_exc()
        return jsonify({'error': str(e)}), 500

# ce endpoint permet d'obtenir les détails d'un quiz spécifique
@app.route('/api/quizzes/<int:quiz_id>', methods=['GET'])
@jwt_required()
def get_quiz(quiz_id):
    """Obtenir les détails d'un quiz"""
    try:
        print(f"=== GET QUIZ {quiz_id} ===")
        current_user_id = get_jwt_identity()
        
        if isinstance(current_user_id, str):
            current_user_id = int(current_user_id)
        
        user = User.query.get(current_user_id)
        
        if not user:
            return jsonify({'error': 'Utilisateur introuvable'}), 404
        
        quiz = Quiz.query.get_or_404(quiz_id)
        
        # Les admins voient les bonnes réponses
        include_correct = (user.role == 'admin')
        
        print(f"User role: {user.role}, include_correct: {include_correct}")
        
        # IMPORTANT : Créer manuellement le dictionnaire pour contrôler include_correct
        quiz_data = {
            'id': quiz.id,
            'title': quiz.title,
            'description': quiz.description,
            'category': quiz.category,
            'duration_minutes': quiz.duration_minutes,
            'created_at': quiz.created_at.isoformat() if quiz.created_at else None,
            'question_count': len(quiz.questions),
            'questions': []
        }
        
        # Ajouter les questions avec le bon paramètre include_correct
        for question in quiz.questions:
            question_dict = {
                'id': question.id,
                'question_text': question.question_text,
                'question_type': question.question_type,
                'points': question.points,
                'answers': []
            }
            
            # Ajouter les réponses
            for answer in question.answers:
                answer_dict = {
                    'id': answer.id,
                    'answer_text': answer.answer_text
                }
                
                # CRITIQUE : Ajouter is_correct pour les admins
                if include_correct:
                    answer_dict['is_correct'] = bool(answer.is_correct)
                    print(f"  Answer {answer.id}: '{answer.answer_text}' -> is_correct={answer.is_correct} (type: {type(answer.is_correct)})")
                
                question_dict['answers'].append(answer_dict)
            
            quiz_data['questions'].append(question_dict)
        
        # Mélanger les réponses pour les participants
        if not include_correct:
            import random
            for question in quiz_data['questions']:
                random.shuffle(question['answers'])
        
        print(f"✅ Quiz {quiz_id} récupéré avec {len(quiz_data['questions'])} questions")
        return jsonify(quiz_data), 200
        
    except Exception as e:
        print(f"❌ Erreur get_quiz: {e}")
        import traceback
        traceback.print_exc()
        return jsonify({'error': str(e)}), 500
    
@app.route('/api/quizzes', methods=['POST']) #ce endpoint permet de créer un nouveau quiz
@jwt_required()
def create_quiz():
    """Créer un nouveau quiz (admin uniquement)"""
    try:
        print("=== CREATE QUIZ ===")
        current_user_id = get_jwt_identity()
        print(f"User ID: {current_user_id} (type: {type(current_user_id)})")
        
        # Convertir en entier si nécessaire
        if isinstance(current_user_id, str):
            current_user_id = int(current_user_id)
        
        user = User.query.get(current_user_id)
        
        if not user:
            return jsonify({'error': 'Utilisateur introuvable'}), 404
        
        if user.role != 'admin':
            return jsonify({'error': 'Accès refusé. Vous devez être administrateur.'}), 403
        
        data = request.get_json()
        print(f"Données: titre={data.get('title')}, questions={len(data.get('questions', []))}")
        
        # Validation
        if not data.get('title'):
            return jsonify({'error': 'Le titre est requis'}), 400
        
        if not data.get('questions') or len(data['questions']) == 0:
            return jsonify({'error': 'Au moins une question est requise'}), 400
        
        # Créer le quiz
        quiz = Quiz(
            title=data['title'],
            description=data.get('description'),
            category=data.get('category', 'Autre'),
            created_by=current_user_id,
            duration_minutes=data.get('duration_minutes', 30)
        )
        
        db.session.add(quiz)
        db.session.flush()
        
        # Ajouter les questions
        for q_data in data['questions']:
            if not q_data.get('question_text'):
                continue
                
            question = Question(
                quiz_id=quiz.id,
                question_text=q_data['question_text'],
                question_type=q_data.get('question_type', 'multiple_choice'),
                points=q_data.get('points', 1)
            )
            db.session.add(question)
            db.session.flush()
            
            # Ajouter les réponses
            has_correct_answer = False
            for a_data in q_data.get('answers', []):
                if not a_data.get('answer_text'):
                    continue
                    
                is_correct = a_data.get('is_correct', False)
                if is_correct:
                    has_correct_answer = True
                    
                answer = Answer(
                    question_id=question.id,
                    answer_text=a_data['answer_text'],
                    is_correct=is_correct
                )
                db.session.add(answer)
            
            # Vérifier qu'il y a une bonne réponse
            if not has_correct_answer:
                db.session.rollback()
                return jsonify({
                    'error': f'La question "{q_data["question_text"]}" doit avoir au moins une bonne réponse'
                }), 400
        
        db.session.commit()
        print(f"✅ Quiz créé avec succès: id={quiz.id}")
        
        return jsonify({
            'message': 'Quiz créé avec succès ! 🎉',
            'quiz': quiz.to_dict(include_questions=True)
        }), 201
        
    except Exception as e:
        db.session.rollback()
        print(f"❌ Erreur create_quiz: {e}")
        import traceback
        traceback.print_exc()
        return jsonify({'error': str(e)}), 500


@app.route('/api/quizzes/<int:quiz_id>', methods=['DELETE'])#ce endpoint permet de supprimer un quiz existant
@jwt_required()
def delete_quiz(quiz_id):
    """Supprimer un quiz (admin uniquement)"""
    try:
        current_user_id = get_jwt_identity()
        
        # Convertir en entier si nécessaire
        if isinstance(current_user_id, str):
            current_user_id = int(current_user_id)
        
        user = User.query.get(current_user_id)
        
        if user.role != 'admin':
            return jsonify({'error': 'Accès refusé'}), 403
        
        quiz = Quiz.query.get_or_404(quiz_id)
        db.session.delete(quiz)
        db.session.commit()
        
        return jsonify({'message': 'Quiz supprimé avec succès'}), 200
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500


# ========================================
# ✍️ ROUTES POUR PASSER UN QUIZ
# ========================================
#ce endpoint permet de démarrer une tentative de quiz
@app.route('/api/quizzes/<int:quiz_id>/start', methods=['POST'])
@jwt_required()
def start_quiz(quiz_id):
    """Démarrer une tentative de quiz"""
    try:
        current_user_id = get_jwt_identity()
        
        # Convertir en entier si nécessaire
        if isinstance(current_user_id, str):
            current_user_id = int(current_user_id)
        
        quiz = Quiz.query.get_or_404(quiz_id)
        
        total_points = sum(q.points for q in quiz.questions)
        
        attempt = QuizAttempt(
            user_id=current_user_id,
            quiz_id=quiz_id,
            total_points=total_points
        )
        
        db.session.add(attempt)
        db.session.commit()
        
        quiz_data = quiz.to_dict(include_questions=True)
        
        import random
        for question in quiz_data['questions']:
            random.shuffle(question['answers'])
        
        return jsonify({
            'message': 'Quiz démarré ! Bonne chance ! 🍀',
            'attempt_id': attempt.id,
            'quiz': quiz_data
        }), 201
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500


@app.route('/api/attempts/<int:attempt_id>/submit', methods=['POST'])
@jwt_required()
def submit_quiz(attempt_id):
    """Soumettre les réponses d'un quiz"""
    try:
        current_user_id = get_jwt_identity()
        
        # Convertir en entier si nécessaire
        if isinstance(current_user_id, str):
            current_user_id = int(current_user_id)
        
        data = request.get_json()
        
        attempt = QuizAttempt.query.get_or_404(attempt_id)
        
        if attempt.user_id != current_user_id:
            return jsonify({'error': 'Accès refusé'}), 403
        
        if attempt.completed_at:
            return jsonify({'error': 'Ce quiz a déjà été soumis'}), 400
        
        score = 0
        
        for answer_data in data.get('answers', []):
            question_id = answer_data.get('question_id')
            answer_id = answer_data.get('answer_id')
            
            if not question_id or not answer_id:
                continue
            
            answer = Answer.query.get(answer_id)
            question = Question.query.get(question_id)
            
            if not answer or not question:
                continue
            
            is_correct = answer.is_correct
            if is_correct:
                score += question.points
            
            user_answer = UserAnswer(
                attempt_id=attempt_id,
                question_id=question_id,
                answer_id=answer_id,
                is_correct=is_correct
            )
            db.session.add(user_answer)
        
        attempt.score = score
        attempt.completed_at = datetime.utcnow()
        
        db.session.commit()
        
        percentage = round((score / attempt.total_points * 100), 2) if attempt.total_points > 0 else 0
        
        return jsonify({
            'message': 'Quiz terminé ! 🎊',
            'score': float(score),
            'total_points': attempt.total_points,
            'percentage': percentage,
            'attempt_id': attempt.id
        }), 200
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500


@app.route('/api/attempts/<int:attempt_id>/results', methods=['GET'])
@jwt_required()
def get_results(attempt_id):
    """Obtenir les résultats détaillés"""
    try:
        current_user_id = get_jwt_identity()
        
        # Convertir en entier si nécessaire
        if isinstance(current_user_id, str):
            current_user_id = int(current_user_id)
        
        attempt = QuizAttempt.query.get_or_404(attempt_id)
        
        if attempt.user_id != current_user_id:
            user = User.query.get(current_user_id)
            if user.role != 'admin':
                return jsonify({'error': 'Accès refusé'}), 403
        
        results = {
            'attempt': attempt.to_dict(),
            'answers': []
        }
        
        for user_answer in attempt.user_answers:
            question = user_answer.question
            answer = user_answer.answer
            correct_answer = Answer.query.filter_by(
                question_id=question.id, 
                is_correct=True
            ).first()
            
            results['answers'].append({
                'question_id': question.id,
                'question_text': question.question_text,
                'your_answer': answer.answer_text,
                'correct_answer': correct_answer.answer_text if correct_answer else 'N/A',
                'is_correct': user_answer.is_correct,
                'points_earned': question.points if user_answer.is_correct else 0,
                'points_possible': question.points
            })
        
        return jsonify(results), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

#ce endpoint permet d'obtenir l'historique des tentatives
@app.route('/api/my-attempts', methods=['GET'])
@jwt_required()
def get_my_attempts():
    """Obtenir l'historique des tentatives"""
    try:
        current_user_id = get_jwt_identity()
        
        # Convertir en entier si nécessaire
        if isinstance(current_user_id, str):
            current_user_id = int(current_user_id)
        
        attempts = QuizAttempt.query.filter_by(user_id=current_user_id).order_by(
            QuizAttempt.started_at.desc()
        ).all()
        
        return jsonify([attempt.to_dict() for attempt in attempts]), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500


# ========================================
# 🔍 ROUTES DE TEST
# ========================================

@app.route('/api/health', methods=['GET'])
def health():
    """Vérifier que l'API fonctionne"""
    return jsonify({
        'status': 'OK',
        'message': 'L\'API fonctionne parfaitement ! ✅',
        'database': 'Connectée' if db.engine else 'Non connectée'
    }), 200

#ce endpoint permet de tester la connexion à la base de données
@app.route('/api/test-db', methods=['GET'])
def test_db():
    """Tester la connexion à la base de données"""
    try:
        user_count = User.query.count()
        quiz_count = Quiz.query.count()
        
        return jsonify({
            'status': 'OK',
            'message': 'Connexion à la base de données réussie ! ✅',
            'users': user_count,
            'quizzes': quiz_count
        }), 200
    except Exception as e:
        return jsonify({
            'status': 'ERROR',
            'message': 'Erreur de connexion à la base de données',
            'error': str(e)
        }), 500

#ce endpoint permet de modifier un quiz existant (admin uniquement)
@app.route('/api/quizzes/<int:quiz_id>', methods=['PUT'])
@jwt_required()
def update_quiz(quiz_id):
    """Modifier un quiz existant (admin uniquement)"""
    try:
        print(f"\n{'='*60}")
        print(f"=== UPDATE QUIZ {quiz_id} ===")
        print(f"{'='*60}")
        
        current_user_id = get_jwt_identity()
        
        if isinstance(current_user_id, str):
            current_user_id = int(current_user_id)
        
        user = User.query.get(current_user_id)
        
        if not user:
            return jsonify({'error': 'Utilisateur introuvable'}), 404
        
        if user.role != 'admin':
            return jsonify({'error': 'Accès refusé'}), 403
        
        quiz = Quiz.query.get_or_404(quiz_id)
        data = request.get_json()
        
        print(f"Données reçues:")
        print(f"  - Titre: {data.get('title')}")
        print(f"  - Catégorie: {data.get('category')}")
        print(f"  - Nombre de questions: {len(data.get('questions', []))}")
        
        # Mettre à jour les informations du quiz
        quiz.title = data.get('title', quiz.title)
        quiz.description = data.get('description', quiz.description)
        quiz.category = data.get('category', quiz.category)
        quiz.duration_minutes = data.get('duration_minutes', quiz.duration_minutes)
        
        print(f"Quiz mis à jour:")
        print(f"  - Nouveau titre: {quiz.title}")
        print(f"  - Nouvelle catégorie: {quiz.category}")
        
        # Supprimer les anciennes questions et réponses
        print("Suppression des anciennes questions...")
        old_questions = Question.query.filter_by(quiz_id=quiz_id).all()
        for q in old_questions:
            print(f"  - Suppression question: {q.question_text}")
            db.session.delete(q)
        
        db.session.flush()
        print("Anciennes questions supprimées ✓")
        
        # Ajouter les nouvelles questions
        print(f"Ajout de {len(data.get('questions', []))} nouvelles questions...")
        
        for q_index, q_data in enumerate(data.get('questions', [])):
            print(f"\nQuestion {q_index + 1}:")
            print(f"  Texte: {q_data.get('question_text')}")
            print(f"  Points: {q_data.get('points', 1)}")
            print(f"  Nombre de réponses: {len(q_data.get('answers', []))}")
            
            if not q_data.get('question_text'):
                print("  ⚠️ Question sans texte, ignorée")
                continue
                
            question = Question(
                quiz_id=quiz.id,
                question_text=q_data['question_text'],
                question_type=q_data.get('question_type', 'multiple_choice'),
                points=q_data.get('points', 1)
            )
            db.session.add(question)
            db.session.flush()
            print(f"  ✓ Question créée avec ID: {question.id}")
            
            # Ajouter les réponses
            has_correct = False
            for a_index, a_data in enumerate(q_data.get('answers', [])):
                print(f"    Réponse {a_index + 1}:")
                print(f"      Texte: {a_data.get('answer_text')}")
                print(f"      Correcte: {a_data.get('is_correct', False)}")
                
                if not a_data.get('answer_text'):
                    print("      ⚠️ Réponse sans texte, ignorée")
                    continue
                
                is_correct = a_data.get('is_correct', False)
                if is_correct:
                    has_correct = True
                    
                answer = Answer(
                    question_id=question.id,
                    answer_text=a_data['answer_text'],
                    is_correct=is_correct
                )
                db.session.add(answer)
                print(f"      ✓ Réponse ajoutée")
            
            if not has_correct:
                print(f"  ❌ ERREUR: Aucune bonne réponse pour la question '{q_data['question_text']}'")
                db.session.rollback()
                return jsonify({
                    'error': f'La question "{q_data["question_text"]}" doit avoir au moins une bonne réponse'
                }), 400
        
        db.session.commit()
        print(f"\n{'='*60}")
        print(f"✅ Quiz {quiz_id} modifié avec succès")
        print(f"{'='*60}\n")
        
        return jsonify({
            'message': 'Quiz modifié avec succès !',
            'quiz': quiz.to_dict(include_questions=True)
        }), 200
        
    except Exception as e:
        db.session.rollback()
        print(f"\n❌ ERREUR update_quiz: {e}")
        import traceback
        traceback.print_exc()
        print(f"{'='*60}\n")
        return jsonify({'error': str(e)}), 500


# ========================================
# 🚀 LANCEMENT DU SERVEUR
# ========================================

if __name__ == '__main__':
    print("\n" + "="*60)
    print("🚀 Démarrage du serveur Flask...")
    print("📍 API disponible sur : http://172.30.40.76:5000")
    print("🔗 Test base de données : http://172.30.40.76:5000/api/test-db") 
    print("="*60 + "\n") 
    
    app.run(debug=True, host='0.0.0.0', port=5000)