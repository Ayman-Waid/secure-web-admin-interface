# Guide Détaillé : Code, Concepts et Définitions

Ce document est une plongée en profondeur dans le code de votre projet. Nous allons prendre chaque partie importante, montrer le code correspondant, et expliquer les termes techniques.

---

## 1. Le Cœur du Système : Node.js et Express

### Le Code (`src/app.js`)
```javascript
const express = require('express');
const https = require('https');
const app = express();

// ... (configuration) ...

https.createServer(options, app).listen(8443, () => {
  console.log('Admin app running at https://localhost:8443');
});
```

### L'Explication
Ici, nous créons le serveur web. Au lieu d'utiliser le protocole HTTP classique (qui est comme envoyer une carte postale lisible par tous), nous utilisons **HTTPS** (qui met la carte postale dans une enveloppe blindée).

### Définitions
*   **Node.js** : C'est le moteur qui permet d'exécuter du code JavaScript sur un ordinateur (serveur) et non dans un navigateur.
*   **Express** : C'est un "Framework" (une boîte à outils) pour Node.js qui facilite la création de serveurs web. Il gère les "routes" (les URLs comme `/login` ou `/dashboard`).
*   **HTTPS (HyperText Transfer Protocol Secure)** : Version sécurisée de HTTP. Elle utilise le chiffrement TLS pour empêcher les espions de lire les données qui transitent entre vous et le serveur.
*   **Port 8443** : Une "porte" numérique sur votre ordinateur. Le port 443 est le standard pour HTTPS, mais comme nous sommes en développement, nous utilisons souvent 8443 pour ne pas gêner le système.

---

## 2. La Protection Automatique : Helmet et Rate Limit

### Le Code (`src/app.js`)
```javascript
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');

app.use(helmet()); // Active le bouclier

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // 5 essais maximum
  message: 'Trop de tentatives, réessayez plus tard.'
});
app.use('/login', loginLimiter);
```

### L'Explication
*   **Helmet** : Imaginez que votre site envoie des lettres. Helmet ajoute automatiquement des tampons de sécurité sur l'enveloppe (les "En-têtes HTTP") pour dire au navigateur : "N'ouvre pas ça si ça vient d'un site bizarre", "N'affiche pas ça dans une petite fenêtre (iframe)", etc.
*   **Rate Limit** : C'est un compteur à l'entrée. Si une personne (une adresse IP) essaie de se connecter 6 fois en 15 minutes, on la bloque. C'est pour empêcher les robots de deviner le mot de passe.

### Définitions
*   **Middleware** : Une fonction qui s'exécute *entre* le moment où le serveur reçoit une demande et le moment où il répond. Helmet et RateLimit sont des middlewares : ils interceptent la demande pour vérifier la sécurité.
*   **Brute-force** : Une attaque où un pirate essaie toutes les combinaisons possibles de mots de passe jusqu'à trouver le bon. Le Rate Limit empêche cela.
*   **En-têtes HTTP (Headers)** : Des métadonnées invisibles envoyées avec la page web qui donnent des instructions au navigateur (ex: "Ceci est du texte", "Ceci est sécurisé").

---

## 3. La Carte d'Accès : Les Sessions et Cookies

### Le Code (`src/app.js`)
```javascript
app.use(session({
  name: 'sid', // Nom du cookie (Session ID)
  secret: process.env.SESSION_SECRET, // La clé pour signer le cookie
  cookie: {
    httpOnly: true, // Interdit au JavaScript de lire ce cookie
    secure: true,   // Ne voyage que via HTTPS
    sameSite: 'strict' // Ne part pas vers d'autres sites
  }
}));
```

### L'Explication
Quand vous vous connectez, le serveur doit se "souvenir" de vous quand vous changez de page. Il crée une **Session** sur le serveur et vous donne un ticket : le **Cookie**.
Ce bloc de code est CRITIQUE pour la sécurité. Il configure ce cookie pour qu'il soit impossible à voler facilement.

### Définitions
*   **Cookie** : Un petit fichier texte stocké par votre navigateur. Ici, il contient juste un numéro (l'ID de session) qui sert de badge d'identification.
*   **HttpOnly** : Une option de sécurité qui empêche les scripts malveillants (XSS) de voler votre cookie. Si un pirate injecte du code JS sur votre page, il ne pourra pas lire ce cookie.
*   **Secure** : Une option qui oblige le cookie à ne transiter QUE si la connexion est chiffrée (HTTPS). On ne l'envoie jamais en clair.
*   **SameSite** : Empêche le navigateur d'envoyer ce cookie si la demande vient d'un autre site web. Cela protège contre les attaques CSRF (où un site piège vous fait cliquer sur un lien pour agir à votre place).

---

## 4. Le Secret Bien Gardé : Hachage des Mots de Passe

### Le Code (`src/auth.js`)
```javascript
const bcrypt = require('bcrypt');

// Pour créer un mot de passe (au début)
const hash = bcrypt.hashSync('monMotDePasse', 10);

// Pour vérifier un mot de passe (à la connexion)
if (bcrypt.compareSync(passwordInput, storedHash)) {
    // C'est bon !
}
```

### L'Explication
On ne stocke **JAMAIS** les mots de passe en clair (comme "123456") dans la base de données. Si on se fait pirater, les voleurs auraient tous les mots de passe.
À la place, on les **Hache**. On transforme "123456" en une soupe de caractères incompréhensible (ex: `$2b$10$Kix...`). C'est irréversible. On ne peut pas retrouver "123456" à partir du hachage.
Pour vérifier le mot de passe, on hache ce que l'utilisateur tape et on compare avec le hachage stocké.

### Définitions
*   **Hachage (Hashing)** : Transformation mathématique à sens unique. Contrairement au chiffrement, il n'y a pas de clé pour déchiffrer.
*   **Bcrypt** : Un algorithme de hachage lent et sécurisé, conçu spécifiquement pour les mots de passe. Il est lent exprès pour ralentir les ordinateurs des pirates qui essaieraient de deviner les mots de passe.
*   **Salt (Sel)** : Des données aléatoires ajoutées au mot de passe avant le hachage. Cela garantit que deux utilisateurs avec le même mot de passe ("123456") auront des hachages différents.

---

## 5. La Logique Métier : Forcer le Changement de Mot de Passe

### Le Code (`src/app.js` - Route `/login`)
```javascript
app.post('/login', (req, res) => {
  // 1. On vérifie le mot de passe
  if (auth.authenticate(username, password)) {
    
    // 2. On régénère la session (Sécurité anti-fixation)
    req.session.regenerate(() => {
      req.session.user = username;

      // 3. LE TEST CRUCIAL : Est-ce le mot de passe par défaut ?
      if (auth.isDefaultPassword(username)) {
        req.session.forceChange = true; // On marque l'utilisateur
        return res.redirect('/change-default-password'); // On le force à aller changer
      }

      // Sinon, bienvenue !
      res.redirect('/');
    });
  }
});
```

### L'Explication
C'est ici que se joue la fonctionnalité principale du projet.
1.  L'utilisateur envoie ses infos.
2.  Si c'est bon, on crée une nouvelle session propre (`regenerate`).
3.  On regarde dans `auth.js` si cet utilisateur a le drapeau `usingDefault: true`.
4.  Si OUI : On l'interdit d'aller sur l'accueil (`/`) et on le redirige de force vers la page de changement de mot de passe.
5.  Tant qu'il n'a pas changé son mot de passe, il restera bloqué dans ce mode `forceChange`.

### Définitions
*   **Fixation de Session** : Une attaque où le pirate vous donne son propre ID de session avant que vous ne vous connectiez. `req.session.regenerate()` contre cela en créant un nouvel ID tout neuf dès que vous vous connectez.
*   **Redirection** : Le serveur envoie un ordre au navigateur : "Ne reste pas ici, va immédiatement à cette autre adresse URL".

---

## Résumé pour Débutant

| Concept | Analogie | Terme Technique |
| :--- | :--- | :--- |
| **HTTPS** | Enveloppe blindée | Chiffrement TLS |
| **Session** | Badge visiteur temporaire | Cookie HttpOnly/Secure |
| **Bcrypt** | Broyeuse à papier (irréversible) | Hachage (Hashing) |
| **Middleware** | Le portique de sécurité à l'entrée | Express Middleware |
| **Rate Limit** | "Revenez dans 15 minutes" | Protection Brute-force |

J'espère que cette version détaillée avec le code vous aide à mieux comprendre la mécanique interne de votre projet !