import os
from datetime import timedelta

class Config:
    # Configuration MySQL pour Docker
    # On lit les variables d'environnement injectées par Docker
    
    MYSQL_HOST = os.getenv('MYSQL_HOST', 'db')
    MYSQL_PORT = os.getenv('MYSQL_PORT', '3306')
    MYSQL_DATABASE = os.getenv('MYSQL_DATABASE', 'quiz_db')
    MYSQL_USER = os.getenv('MYSQL_USER', 'root')
    MYSQL_PASSWORD = os.getenv('MYSQL_PASSWORD', '')
    
    # Construction de l'URI de connexion
    SQLALCHEMY_DATABASE_URI = f'mysql+pymysql://{MYSQL_USER}:{MYSQL_PASSWORD}@{MYSQL_HOST}:{MYSQL_PORT}/{MYSQL_DATABASE}'
    
    SQLALCHEMY_TRACK_MODIFICATIONS = False
    SQLALCHEMY_ECHO = False
    
    # Clés secrètes depuis les variables d'environnement
    SECRET_KEY = os.getenv('SECRET_KEY', 'dev-secret-key-change-in-production-2024')
    JWT_SECRET_KEY = os.getenv('JWT_SECRET_KEY', 'jwt-secret-key-change-in-production-2024')
    JWT_ACCESS_TOKEN_EXPIRES = timedelta(hours=24)
    
    # CORS - autoriser le frontend
    CORS_ORIGINS = ['http://localhost', 'http://localhost:80', 'http://localhost:3000', 'http://localhost:8900', 'http://172.30.40.76:8900']

