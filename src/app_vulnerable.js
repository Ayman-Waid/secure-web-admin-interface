const fs = require('fs');
const http = require('http');
const path = require('path');
const express = require('express');
const session = require('express-session');
// VULNERABILITY: No Helmet
// const helmet = require('helmet');
// VULNERABILITY: No Rate Limit
// const rateLimit = require('express-rate-limit');
const { initAuth, authenticate, isDefaultPassword, changePassword, resetAdmin } = require('./auth_vulnerable');

const app = express();

// VULNERABILITY: No Security Headers
// app.use(helmet());

app.use(express.json());
app.use(express.urlencoded({ extended: false }));

app.use(express.static(path.join(__dirname, '..', 'public')));

// SESSION SETUP (VULNERABLE)
app.use(session({
    name: 'sid',
    secret: 'weak-secret-key', // VULNERABILITY: Weak secret
    resave: false,
    saveUninitialized: true, // VULNERABILITY: Save uninitialized
    cookie: {
        httpOnly: false, // VULNERABILITY: Accessible by JS
        secure: false,   // VULNERABILITY: Transmitted over HTTP
        sameSite: 'lax', // VULNERABILITY: Weak CSRF protection
        maxAge: 24 * 60 * 60 * 1000 // 24 hours
    }
}));

// VULNERABILITY: No Rate Limiter
// const loginLimiter = ...

initAuth();
resetAdmin(); // Ensure admin password is reset on start

// --- ROUTES ---

// API: Session Info (For Dashboard)
app.get('/api/session-info', (req, res) => {
    if (!req.session.user) return res.status(401).json({ error: 'Unauthorized' });
    res.json({
        sessionId: req.sessionID,
        cookie: req.session.cookie,
        maxAge: req.session.cookie.maxAge
    });
});

// API: Regenerate Session
app.post('/api/regenerate-session', (req, res) => {
    if (!req.session.user) return res.status(401).json({ error: 'Unauthorized' });
    req.session.regenerate(err => {
        if (err) return res.json({ success: false });
        // Restore user session
        req.session.user = 'admin';
        res.json({ success: true, newId: req.sessionID });
    });
});

app.get('/', (req, res) => {
    if (!req.session.user) return res.redirect('/login');
    // VULNERABILITY: No forced password change check
    // if (req.session.forceChange) return res.redirect('/change-default-password');
    res.sendFile(path.join(__dirname, '..', 'views', 'dashboard.html'));
});

app.get('/login', (req, res) => {
    if (req.session.user) return res.redirect('/');
    res.sendFile(path.join(__dirname, '..', 'public', 'login.html'));
});

app.post('/login', (req, res) => {
    const { username, password } = req.body;

    if (authenticate(username, password)) {
        // VULNERABILITY: No session regeneration on login
        // req.session.regenerate(...) 

        req.session.user = username;

        // VULNERABILITY: No default password check
        /*
        if (isDefaultPassword(username)) {
            req.session.forceChange = true;
            return res.json({ 
              success: true, 
              redirect: '/change-default-password', 
              message: 'Login successful! Please secure your account.' 
            });
        }
        */

        res.json({
            success: true,
            redirect: '/',
            message: 'Welcome back, Admin.'
        });
    } else {
        res.json({ success: false, message: 'Invalid username or password.' });
    }
});

app.get('/change-default-password', (req, res) => {
    if (!req.session.user) return res.redirect('/login');
    res.sendFile(path.join(__dirname, '..', 'views', 'change-password.html'));
});

app.post('/change-default-password', (req, res) => {
    if (!req.session.user) return res.status(403).json({ success: false });

    const { newPassword } = req.body;

    if (changePassword(req.session.user, newPassword)) {
        res.json({
            success: true,
            redirect: '/',
            message: 'Password updated!'
        });
    } else {
        res.json({ success: false, message: 'Error updating password.' });
    }
});

app.get('/logout', (req, res) => {
    resetAdmin();
    req.session.destroy(() => {
        res.clearCookie('sid');
        res.redirect('/login');
    });
});

// HTTP SERVER (VULNERABLE)
http.createServer(app).listen(3000, () => {
    console.log('-------------------------------------------');
    console.log('Vulnerable Server Running: http://localhost:3000');
    console.log('-------------------------------------------');
});
