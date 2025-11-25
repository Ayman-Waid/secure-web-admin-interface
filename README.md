# Rapport de Projet : Sécurisation des Interfaces d'Administration Web

**Auteur :** Assistant de Projet Automatisé  
**Date :** 24 Novembre 2025

## 1. Introduction

Ce rapport détaille la réalisation technique du projet **"Securing Web Admin Interfaces"**. L'objectif principal était de concevoir une interface d'administration web robuste, démontrant l'application de mesures de sécurité essentielles pour protéger les données sensibles et l'accès administrateur.

Contrairement à une application web standard, ce projet met l'accent sur le **durcissement (hardening)** : chiffrement des transports, sécurisation des cookies, protection contre les attaques automatisées et gestion stricte des mots de passe.

## 2. Architecture Technique

Le projet est construit sur une stack moderne et légère :
*   **Runtime** : Node.js
*   **Framework Web** : Express.js
*   **Base de Données** : SQLite (via `better-sqlite3`) pour la persistance des utilisateurs.
*   **Sécurité** : `helmet`, `express-session`, `express-rate-limit`, `bcrypt`.

## 3. Implémentation Détaillée et Intégration du Code

Cette section explique comment chaque mécanisme de sécurité a été implémenté, avec des extraits de code provenant directement des fichiers sources du projet.

### 3.1. Chiffrement HTTPS (Transport Layer Security)

Pour garantir la confidentialité des échanges, le serveur n'accepte que les connexions HTTPS. Nous utilisons le module natif `https` de Node.js en lui fournissant les certificats générés (via `mkcert` pour le développement local).

**Fichier : `src/app.js`**
```javascript
const https = require('https');
const fs = require('fs');

// Chargement des clés et certificats
const certDir = path.join(__dirname, '..', 'certs');
const options = {
  key: fs.readFileSync(path.join(certDir, 'server.key')), // Clé privée
  cert: fs.readFileSync(path.join(certDir, 'server.crt')) // Certificat public
};

// Création du serveur HTTPS sur le port 8443
https.createServer(options, app).listen(8443, () => {
  console.log('Secure Server Running: https://localhost:8443');
});
```
*Pourquoi ?* Cela empêche l'interception des données (Man-in-the-Middle) et assure que les identifiants ne circulent jamais en clair.

### 3.2. En-têtes HTTP Sécurisés (Helmet)

Nous utilisons le middleware `helmet` pour configurer automatiquement les en-têtes HTTP et protéger l'application contre des attaques courantes comme le XSS ou le Clickjacking.

**Fichier : `src/app.js`**
```javascript
const helmet = require('helmet');

// Application des en-têtes de sécurité
app.use(helmet({
  contentSecurityPolicy: false, // Désactivé temporairement pour le debug si nécessaire
}));
```
*Impact :*
*   `Strict-Transport-Security` : Force le navigateur à utiliser HTTPS.
*   `X-Frame-Options` : Empêche l'inclusion du site dans une iframe (anti-clickjacking).
*   `X-Content-Type-Options` : Bloque le "MIME sniffing".

### 3.3. Gestion Sécurisée des Sessions

La configuration de la session est critique. Nous utilisons `express-session` avec des paramètres stricts pour les cookies.

**Fichier : `src/app.js`**
```javascript
app.use(session({
  name: 'sid', // Nom générique pour ne pas divulguer la techno utilisée
  secret: 'super-secret-key...', // Clé de signature (à cacher en prod)
  cookie: {
    httpOnly: true, // Interdit l'accès au cookie via JavaScript (anti-XSS)
    secure: true,   // Le cookie n'est envoyé que sur HTTPS
    sameSite: 'strict', // Protection contre le CSRF
    maxAge: 30 * 60 * 1000 // Expiration après 30 minutes
  }
}));
```

### 3.4. Protection contre la Force Brute (Rate Limiting)

Pour empêcher un attaquant de deviner le mot de passe admin en essayant des milliers de combinaisons, nous limitons le nombre de tentatives de connexion autorisées par adresse IP.

**Fichier : `src/app.js`**
```javascript
const rateLimit = require('express-rate-limit');

const loginLimiter = rateLimit({
  windowMs: 5 * 60 * 1000, // Fenêtre de 5 minutes
  max: 5, // Max 5 tentatives par IP
  message: { success: false, message: 'Trop de tentatives. Réessayez dans 5 minutes.' }
});

// Application du limiteur uniquement sur la route POST /login
app.post('/login', loginLimiter, (req, res) => { ... });
```

### 3.5. Authentification et Hachage des Mots de Passe

Les mots de passe ne sont jamais stockés en clair. Nous utilisons `bcrypt` pour le hachage et la vérification.

**Fichier : `src/auth.js`**

*Hachage (à la création ou modification) :*
```javascript
function hashPassword(password) {
  return bcrypt.hashSync(password, 10); // 10 tours de salage
}
```

*Vérification (au login) :*
```javascript
function authenticate(username, password) {
  const user = getUserByUsername(username);
  if (!user) return false;
  
  // Comparaison sécurisée du hash
  const match = bcrypt.compareSync(password, user.password);
  return match;
}
```

*Politique de changement forcé :*
Si l'utilisateur utilise encore le mot de passe par défaut ("admin"), le système le détecte via un flag en base de données (`usingDefault`) et redirige vers la page de changement de mot de passe.

## 4. Structure des Fichiers Clés

*   `src/app.js` : Serveur principal, configuration Express et HTTPS.
*   `src/auth.js` : Logique métier pour les utilisateurs (SQLite + Bcrypt).
*   `certs/` : Contient `server.crt` et `server.key`.
*   `public/` : Interface utilisateur (HTML/CSS).
*   `scripts/reset_db.js` : Script pour remettre la base de données à zéro.

## 5. Conclusion

Ce projet démontre qu'avec quelques bibliothèques standards (`helmet`, `bcrypt`) et une configuration rigoureuse (`cookie: { secure: true }`, HTTPS), il est possible d'élever significativement le niveau de sécurité d'une application Node.js. L'intégration de ces pratiques dès la conception (Security by Design) est indispensable pour tout panneau d'administration moderne.
