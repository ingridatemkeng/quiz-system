# Étape 1 : Builder (construction de l'application React)
FROM node:18-alpine AS builder

WORKDIR /app

# Copier les fichiers de dépendances
COPY package*.json ./

# Installer les dépendances 
RUN npm install --silent

# Copier tout le code source
COPY . .

# Construire l'application React pour production
RUN npm run build

# Étape 2 : Serveur (servir l'application avec nginx)
FROM nginx:alpine

# Copier le build React dans nginx
COPY --from=builder /app/build /usr/share/nginx/html

# Copier la configuration nginx personnalisée
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Exposer le port 80
EXPOSE 80

# Nginx démarre automatiquement
CMD ["nginx", "-g", "daemon off;"]