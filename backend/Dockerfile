# Image de base : Python 3.11 (comme choisir l'ingrédient principal)
FROM python:3.11-slim

# Définit le répertoire de travail dans le conteneur
WORKDIR /app

# Copie le fichier des dépendances
COPY requirements.txt .

# Installe les dépendances Python
RUN pip install --no-cache-dir -r requirements.txt

# Copie tout le code du backend dans le conteneur
COPY . .

# Exposer le port 5000 (Flask)
EXPOSE 5000

# Commande pour démarrer l'application
CMD ["python", "app.py"]