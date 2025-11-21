# Ce fichier définit la structure de nos données. 
# Chaque classe représente une table de la base de données

from flask_sqlalchemy import SQLAlchemy
from datetime import datetime
import bcrypt

# Créer l'objet base de données
db = SQLAlchemy()


# ========== MODÈLE USER (Utilisateur) ==========
class User(db.Model):
    """Représente un utilisateur (admin ou participant)"""
    __tablename__ = 'users'
    
    # Colonnes de la table
    id = db.Column(db.Integer, primary_key=True)  # ID unique auto-incrémenté
    username = db.Column(db.String(50), unique=True, nullable=False)  # Nom unique
    password = db.Column(db.String(255), nullable=False)  # Mot de passe crypté
    email = db.Column(db.String(100), unique=True, nullable=False)  # Email unique
    role = db.Column(db.Enum('admin', 'participant'), default='participant')  # Rôle
    created_at = db.Column(db.DateTime, default=datetime.utcnow)  # Date de création
    
    def set_password(self, password):
        """Crypter le mot de passe avant de le sauvegarder"""
        # bcrypt ajoute automatiquement du "sel" pour plus de sécurité
        hashed = bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt())
        self.password = hashed.decode('utf-8')
    
    def check_password(self, password):
        """Vérifier si le mot de passe est correct"""
        return bcrypt.checkpw(
            password.encode('utf-8'), 
            self.password.encode('utf-8')
        )
    
    def to_dict(self):
        """Convertir l'utilisateur en dictionnaire (pour JSON)"""
        return {
            'id': self.id,
            'username': self.username,
            'email': self.email,
            'role': self.role,
            'created_at': self.created_at.isoformat() if self.created_at else None
        }


# ========== MODÈLE QUIZ ==========
class Quiz(db.Model):
    """Représente un quiz créé par un admin"""
    __tablename__ = 'quizzes'
    
    id = db.Column(db.Integer, primary_key=True)
    title = db.Column(db.String(200), nullable=False)  # Titre du quiz
    description = db.Column(db.Text)  # Description (optionnelle)
    category = db.Column(db.String(50), default='Autre')
    # category = db.Column(db.Enum(
    #     'Mathématiques', 
    #     'Sciences', 
    #     'Informatique', 
    #     'Histoire', 
    #     'Géographie', 
    #     'Langues',
    #     'Culture Générale',
    #     'Sport',
    #     'Arts',
    #     'Autre'
    # ), default='Autre')  # Catégorie du quiz
    created_by = db.Column(db.Integer, db.ForeignKey('users.id'))  # Qui l'a créé
    duration_minutes = db.Column(db.Integer, default=30)  # Durée en minutes
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    
    # Relations avec les autres tables
    questions = db.relationship('Question', backref='quiz', lazy=True, 
                               cascade='all, delete-orphan')
    creator = db.relationship('User', backref='created_quizzes')
    
    def to_dict(self, include_questions=False):
        """Convertir le quiz en dictionnaire"""
        data = {
            'id': self.id,
            'title': self.title,
            'description': self.description,
            'category': self.category, 
            'duration_minutes': self.duration_minutes,
            'created_at': self.created_at.isoformat() if self.created_at else None,
            'question_count': len(self.questions)
        }
        # Inclure les questions seulement si demandé
        if include_questions:
            data['questions'] = [q.to_dict() for q in self.questions]
        return data


# ========== MODÈLE QUESTION ==========
class Question(db.Model):
    """Représente une question dans un quiz"""
    __tablename__ = 'questions'
    
    id = db.Column(db.Integer, primary_key=True)
    quiz_id = db.Column(db.Integer, db.ForeignKey('quizzes.id'), nullable=False)
    question_text = db.Column(db.Text, nullable=False)  # Le texte de la question
    question_type = db.Column(db.Enum('multiple_choice', 'true_false'), 
                             default='multiple_choice')
    points = db.Column(db.Integer, default=1)  # Points attribués
    
    # Relation avec les réponses
    answers = db.relationship('Answer', backref='question', lazy=True,
                            cascade='all, delete-orphan')
    
    def to_dict(self, include_correct=False):
        """Convertir la question en dictionnaire"""
        return {
            'id': self.id,
            'question_text': self.question_text,
            'question_type': self.question_type,
            'points': self.points,
            'answers': [a.to_dict(include_correct) for a in self.answers]
        }


# ========== MODÈLE ANSWER (Réponse) ==========
class Answer(db.Model):
    """Représente une option de réponse pour une question"""
    __tablename__ = 'answers'
    
    id = db.Column(db.Integer, primary_key=True)
    question_id = db.Column(db.Integer, db.ForeignKey('questions.id'), nullable=False)
    answer_text = db.Column(db.Text, nullable=False)  # Le texte de la réponse
    is_correct = db.Column(db.Boolean, default=False)  # Est-ce la bonne réponse ?
    
    def to_dict(self, include_correct=False):
        """Convertir la réponse en dictionnaire"""
        data = {
            'id': self.id,
            'answer_text': self.answer_text
        }
        # Montrer si c'est correct seulement aux admins
        if include_correct:
            data['is_correct'] = bool(self.is_correct) if self.is_correct is not None else False
        return data


# ========== MODÈLE QUIZ ATTEMPT (Tentative) ==========
class QuizAttempt(db.Model):
    """Représente une tentative de quiz par un utilisateur"""
    __tablename__ = 'quiz_attempts'
    
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    quiz_id = db.Column(db.Integer, db.ForeignKey('quizzes.id'), nullable=False)
    score = db.Column(db.Numeric(5, 2), default=0)  # Score obtenu
    total_points = db.Column(db.Integer, default=0)  # Points totaux possibles
    started_at = db.Column(db.DateTime, default=datetime.utcnow)  # Quand commencé
    completed_at = db.Column(db.DateTime)  # Quand terminé (null si en cours)
    
    # Relations
    user_answers = db.relationship('UserAnswer', backref='attempt', lazy=True,
                                  cascade='all, delete-orphan')
    user = db.relationship('User', backref='attempts')
    quiz = db.relationship('Quiz', backref='attempts')
    
    def to_dict(self):
        """Convertir la tentative en dictionnaire"""
        percentage = 0
        if self.total_points > 0:
            percentage = round((float(self.score) / self.total_points * 100), 2)
        
        return {
            'id': self.id,
            'user_id': self.user_id,
            'quiz_id': self.quiz_id,
            'quiz_title': self.quiz.title if self.quiz else None,
            'score': float(self.score) if self.score else 0,
            'total_points': self.total_points,
            'percentage': percentage,
            'started_at': self.started_at.isoformat() if self.started_at else None,
            'completed_at': self.completed_at.isoformat() if self.completed_at else None,
            'is_completed': self.completed_at is not None
        }


# ========== MODÈLE USER ANSWER (Réponse utilisateur) ==========
class UserAnswer(db.Model):
    """Représente une réponse donnée par un utilisateur"""
    __tablename__ = 'user_answers'
    
    id = db.Column(db.Integer, primary_key=True)
    attempt_id = db.Column(db.Integer, db.ForeignKey('quiz_attempts.id'), nullable=False)
    question_id = db.Column(db.Integer, db.ForeignKey('questions.id'), nullable=False)
    answer_id = db.Column(db.Integer, db.ForeignKey('answers.id'), nullable=False)
    is_correct = db.Column(db.Boolean, default=False)  # Réponse correcte ou non
    
    # Relations
    question = db.relationship('Question')
    answer = db.relationship('Answer')