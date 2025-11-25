const fs = require('fs');
const https = require('https');
const path = require('path');
const express = require('express');
const session = require('express-session');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const { initAuth, authenticate, isDefaultPassword, changePassword, resetAdmin } = require('./auth');

const app = express();

// SECURITY HEADERS
app.use(helmet({
  contentSecurityPolicy: false, // DISABLED FOR DEBUGGING
}));

// PARSING
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

// SERVE STATIC FILES (CSS, JS)
app.use(express.static(path.join(__dirname, '..', 'public')));

// SESSION SETUP
app.set('trust proxy', 1);
app.use(session({
  name: 'sid',
  secret: 'super-secret-key-change-this-immediately',
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    secure: true, // Requires HTTPS
    sameSite: 'strict',
    maxAge: 30 * 60 * 1000 // 30 mins
  }
}));

// RATE LIMITER
const loginLimiter = rateLimit({
  windowMs: 5 * 60 * 1000, // 5 minutes
  max: 5, // Limit each IP to 5 login requests per windowMs
  message: { success: false, message: 'Too many login attempts. Please try again in 5 minutes.' },
  standardHeaders: true,
  legacyHeaders: false,
});

// INIT DB
initAuth();
resetAdmin(); // Ensure admin password is reset on start

// --- ROUTES ---

// API: Session Info (For Dashboard)
app.get('/api/session-info', (req, res) => {
  if (!req.session.user) return res.status(401).json({ error: 'Unauthorized' });
  res.json({
    sessionId: req.sessionID, // In secure mode, this might be hashed or we show a masked version
    cookie: req.session.cookie,
    maxAge: req.session.cookie.maxAge
  });
});

// API: Regenerate Session
app.post('/api/regenerate-session', (req, res) => {
  if (!req.session.user) return res.status(401).json({ error: 'Unauthorized' });
  req.session.regenerate(err => {
    if (err) return res.json({ success: false });
    req.session.user = 'admin'; // Restore session
    res.json({ success: true, newId: req.sessionID });
  });
});

// 1. Dashboard (Protected)
app.get('/', (req, res) => {
  if (!req.session.user) return res.redirect('/login');
  if (req.session.forceChange) return res.redirect('/change-default-password');
  res.sendFile(path.join(__dirname, '..', 'views', 'dashboard.html'));
});

// 2. Login Page (Public)
app.get('/login', (req, res) => {
  if (req.session.user) return res.redirect('/');
  res.sendFile(path.join(__dirname, '..', 'public', 'login.html'));
});

// 3. Login Action (Returns JSON for Popup)
app.post('/login', loginLimiter, (req, res) => {
  const { username, password } = req.body; // Expecting JSON now

  console.log('Login Request:', { username, password }); // DEBUG LOG

  if (authenticate(username, password)) {
    req.session.regenerate(err => {
      if (err) return res.status(500).json({ success: false, message: 'Session Error' });

      req.session.user = username;

      if (isDefaultPassword(username)) {
        req.session.forceChange = true;
        // Send JSON Success with Redirect URL
        return res.json({
          success: true,
          redirect: '/change-default-password',
          message: 'Login successful! Please secure your account.'
        });
      }

      res.json({
        success: true,
        redirect: '/',
        message: 'Welcome back, Admin.'
      });
    });
  } else {
    res.json({ success: false, message: 'Invalid username or password.' });
  }
});

// 4. Change Password Page (Protected)
app.get('/change-default-password', (req, res) => {
  if (!req.session.user) return res.redirect('/login');
  if (!req.session.forceChange) return res.redirect('/');
  res.sendFile(path.join(__dirname, '..', 'views', 'change-password.html'));
});

// 5. Change Password Action (Returns JSON for Popup)
app.post('/change-default-password', (req, res) => {
  if (!req.session.user || !req.session.forceChange) {
    return res.status(403).json({ success: false, message: 'Unauthorized session.' });
  }

  const { newPassword } = req.body;

  if (changePassword(req.session.user, newPassword)) {
    req.session.forceChange = false;
    res.json({
      success: true,
      redirect: '/',
      message: 'Password updated! Redirecting to dashboard...'
    });
  } else {
    res.json({ success: false, message: 'Password must be at least 8 characters.' });
  }
});

// 6. Logout
app.get('/logout', (req, res) => {
  resetAdmin(); // Reset demo
  req.session.destroy(() => {
    res.clearCookie('sid');
    res.redirect('/login');
  });
});

// --- HTTPS SERVER ---
const certDir = path.join(__dirname, '..', 'certs');
try {
  const options = {
    key: fs.readFileSync(path.join(certDir, 'server.key')),
    cert: fs.readFileSync(path.join(certDir, 'server.crt'))
  };

  https.createServer(options, app).listen(8443, () => {
    console.log('-------------------------------------------');
    console.log('Secure Server Running: https://localhost:8443');
    console.log('-------------------------------------------');
  });
} catch (e) {
  console.error('CRITICAL ERROR: Missing SSL Certificates in /certs folder.');
  process.exit(1);
}