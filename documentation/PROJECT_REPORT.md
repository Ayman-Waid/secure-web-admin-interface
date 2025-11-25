# Secure Web Admin Console - Complete Project Report

**Project Title:** Web Application Security Demonstration  
**Objective:** Compare Vulnerable vs. Secure Web Application Implementations  
**Date:** November 2024  
**Technology Stack:** Node.js, Express.js, SQLite, HTTPS, Session Management

---

## Executive Summary

This project demonstrates critical web application security concepts by implementing **two parallel versions** of an administrative console:

1. **Vulnerable Version** - Deliberately insecure to demonstrate common attack vectors
2. **Secure Version** - Implements industry-standard security best practices

The project serves as an educational tool for understanding web security vulnerabilities and their mitigations.

---

## Table of Contents

1. [Project Architecture](#1-project-architecture)
2. [Technologies Used](#2-technologies-used)
3. [Security Vulnerabilities Demonstrated](#3-security-vulnerabilities-demonstrated)
4. [Security Implementations](#4-security-implementations)
5. [Detailed Implementation](#5-detailed-implementation)
6. [Testing & Validation](#6-testing--validation)
7. [Deployment & Setup](#7-deployment--setup)
8. [Conclusion](#8-conclusion)

---

## 1. Project Architecture

### 1.1 Dual-Version Structure

```
securing-web-admin/
├── src/
│   ├── app.js              # Secure HTTPS Server (Port 8443)
│   ├── app_vulnerable.js   # Vulnerable HTTP Server (Port 3000)
│   ├── auth.js             # Secure Authentication Module
│   └── auth_vulnerable.js  # Vulnerable Authentication Module
├── public/
│   ├── login.html          # Login Page
│   ├── style_v2.css        # Modern Glassmorphism Design
│   └── style.css           # Legacy Styles
├── views/
│   ├── dashboard.html      # Admin Dashboard
│   └── change-password.html # Password Change Interface
├── data/
│   ├── database.db         # Secure SQLite Database
│   └── database_vuln.db    # Vulnerable SQLite Database
├── certs/
│   ├── server.key          # SSL Private Key (mkcert)
│   └── server.crt          # SSL Certificate (mkcert)
└── scripts/
    ├── generate_cert.js    # Self-Signed Cert Generator
    ├── reset_db.js         # Database Reset Utility
    └── debug_auth.js       # Authentication Debugger
```

### 1.2 Architecture Flow

**Secure Version (HTTPS):**
```
Client → HTTPS (Port 8443) → Helmet Headers → Rate Limiter → 
Session Middleware → Authentication (Bcrypt) → Protected Routes → Dashboard
```

**Vulnerable Version (HTTP):**
```
Client → HTTP (Port 3000) → No Security Headers → No Rate Limiting → 
Insecure Session → Weak Auth (MD5) → SQL Injection → Dashboard
```

---

## 2. Technologies Used

### 2.1 Core Technologies

| Technology | Version | Purpose |
|------------|---------|---------|
| **Node.js** | v20.11.1 | JavaScript Runtime |
| **Express.js** | ^4.18.2 | Web Framework |
| **SQLite3** | better-sqlite3 | Database |
| **HTTPS** | Node.js Built-in | Secure Protocol |
| **mkcert** | Latest | Trusted SSL Certificates |

### 2.2 Security Libraries

| Library | Purpose |
|---------|---------|
| **bcrypt** | Password Hashing (10 rounds) |
| **helmet** | HTTP Security Headers |
| **express-session** | Session Management |
| **express-rate-limit** | Brute Force Protection |

### 2.3 Frontend Technologies

- **HTML5** - Semantic Markup
- **CSS3** - Glassmorphism Design
- **JavaScript (Vanilla)** - Form Handling, Fetch API
- **SweetAlert2** - User Feedback Popups
- **Google Fonts (Outfit)** - Modern Typography

---

## 3. Security Vulnerabilities Demonstrated

### 3.1 SQL Injection (Vulnerable Version)

**Location:** `src/auth_vulnerable.js`

```javascript
function getUserByUsername(username) {
  // VULNERABILITY: Direct string concatenation
  const query = `SELECT * FROM users WHERE username = '${username}'`;
  const stmt = db.prepare(query);
  return stmt.get();
}
```

**Exploit Example:**
```sql
Username: admin' OR '1'='1
Password: anything
```

**Impact:** Bypasses authentication, grants unauthorized access.

---

### 3.2 Weak Password Hashing (Vulnerable Version)

**Location:** `src/auth_vulnerable.js`

```javascript
function hashPassword(password) {
  // VULNERABILITY: MD5 is cryptographically broken
  return crypto.createHash('md5').update(password).digest('hex');
}
```

**Issues:**
- MD5 collision attacks
- Fast computation (brute-forceable)
- No salt (rainbow table attacks)

---

### 3.3 Insecure Session Cookies (Vulnerable Version)

**Location:** `src/app_vulnerable.js`

```javascript
app.use(session({
  cookie: {
    httpOnly: false,  // ❌ Accessible via JavaScript (XSS)
    secure: false,    // ❌ Transmitted over HTTP (MITM)
    sameSite: 'lax',  // ❌ Weak CSRF protection
  }
}));
```

**Risks:**
- Session hijacking via XSS
- Man-in-the-Middle attacks
- Cross-Site Request Forgery (CSRF)

---

### 3.4 Lack of Rate Limiting (Vulnerable Version)

**No Protection Against:**
- Brute force password attacks
- Credential stuffing
- Denial of Service (DoS)

---

### 3.5 Missing Security Headers (Vulnerable Version)

**No Helmet.js Implementation:**
- No `X-Frame-Options` (Clickjacking)
- No `Content-Security-Policy` (XSS)
- No `Strict-Transport-Security` (MITM)

---

## 4. Security Implementations

### 4.1 Prepared Statements (Secure Version)

**Location:** `src/auth.js`

```javascript
function getUserByUsername(username) {
  // ✅ SECURE: Parameterized query
  const stmt = db.prepare('SELECT * FROM users WHERE username = ?');
  return stmt.get(username);
}
```

**Protection:** Prevents SQL injection by separating data from query logic.

---

### 4.2 Bcrypt Password Hashing (Secure Version)

**Location:** `src/auth.js`

```javascript
function hashPassword(password) {
  // ✅ SECURE: Bcrypt with 10 rounds
  return bcrypt.hashSync(password, 10);
}

function authenticate(username, password) {
  const user = getUserByUsername(username);
  if (!user) return false;
  return bcrypt.compareSync(password, user.password);
}
```

**Features:**
- Adaptive hashing (configurable rounds)
- Built-in salting
- Slow by design (prevents brute force)

---

### 4.3 Secure Session Configuration (Secure Version)

**Location:** `src/app.js`

```javascript
app.use(session({
  name: 'sid',
  secret: 'super-secret-key-change-this-immediately',
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,      // ✅ Not accessible via JavaScript
    secure: true,        // ✅ HTTPS only
    sameSite: 'strict',  // ✅ Strong CSRF protection
    maxAge: 30 * 60 * 1000  // 30 minutes
  }
}));
```

---

### 4.4 Rate Limiting (Secure Version)

**Location:** `src/app.js`

```javascript
const loginLimiter = rateLimit({
  windowMs: 5 * 60 * 1000, // 5 minutes
  max: 5,                  // Max 5 attempts
  message: { 
    success: false, 
    message: 'Too many login attempts. Please try again in 5 minutes.' 
  }
});

app.post('/login', loginLimiter, (req, res) => { ... });
```

**Protection:** Prevents brute force and credential stuffing attacks.

---

### 4.5 Security Headers (Helmet.js)

**Location:** `src/app.js`

```javascript
app.use(helmet({
  contentSecurityPolicy: false, // Disabled for CDN scripts
}));
```

**Headers Applied:**
- `X-Frame-Options: DENY`
- `X-Content-Type-Options: nosniff`
- `X-XSS-Protection: 1; mode=block`
- `Strict-Transport-Security: max-age=15552000`

---

### 4.6 HTTPS with mkcert

**Certificate Generation:**
```bash
mkcert -install
mkcert -key-file certs/server.key -cert-file certs/server.crt localhost 127.0.0.1 ::1
```

**Features:**
- Trusted by browser (no warnings)
- Valid until 2028
- Supports localhost, IPv4, IPv6

---

## 5. Detailed Implementation

### 5.1 Authentication Flow (Secure Version)

**Step 1: User Login**
```
User submits credentials → POST /login
```

**Step 2: Rate Limit Check**
```
Rate Limiter checks attempts → Allow/Block
```

**Step 3: Database Query**
```
Prepared statement retrieves user → Safe from SQL injection
```

**Step 4: Password Verification**
```
bcrypt.compareSync(password, hash) → True/False
```

**Step 5: Session Creation**
```
Session regenerated → User authenticated → Redirect to dashboard
```

**Step 6: Default Password Check**
```
If password == 'admin' → Force password change
```

---

### 5.2 Password Change Workflow

**Secure Version Logic:**
```javascript
function changePassword(username, newPassword) {
  if (!newPassword || newPassword.length < 8) return false;
  const hashed = hashPassword(newPassword);
  
  // Update password AND mark as non-default
  const stmt = db.prepare(
    'UPDATE users SET password = ?, usingDefault = 0 WHERE username = ?'
  );
  return stmt.run(hashed, username).changes === 1;
}
```

**Validation:**
- Minimum 8 characters
- Clears `usingDefault` flag
- Hashed with bcrypt

---

### 5.3 Session Management

**Session Regeneration (Login):**
```javascript
req.session.regenerate(err => {
  if (err) return res.status(500).json({ error: 'Session Error' });
  req.session.user = username;
  // ...
});
```

**Session Destruction (Logout):**
```javascript
app.get('/logout', (req, res) => {
  resetAdmin(); // Reset demo password
  req.session.destroy(() => {
    res.clearCookie('sid');
    res.redirect('/login');
  });
});
```

---

### 5.4 Frontend Design (Glassmorphism)

**CSS Variables:**
```css
:root {
  --primary: #6366f1;
  --bg-gradient: radial-gradient(circle at top left, #1e1b4b, #0f172a);
  --glass-bg: rgba(255, 255, 255, 0.05);
  --glass-border: rgba(255, 255, 255, 0.1);
}
```

**Card Design:**
```css
.card {
  background: var(--glass-bg);
  backdrop-filter: blur(16px);
  border: 1px solid var(--glass-border);
  box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.5);
}
```

---

## 6. Testing & Validation

### 6.1 Vulnerability Testing

**SQL Injection Test (Vulnerable Version):**
```
URL: http://localhost:3000
Username: admin' OR '1'='1
Password: [anything]
Result: ✅ Login successful (vulnerability confirmed)
```

**SQL Injection Test (Secure Version):**
```
URL: https://localhost:8443
Username: admin' OR '1'='1
Password: [anything]
Result: ❌ Login failed (vulnerability mitigated)
```

---

### 6.2 Rate Limiting Test (Secure Version)

**Test Steps:**
1. Attempt login with wrong password 5 times
2. On 6th attempt, observe error message
3. Wait 5 minutes
4. Retry login

**Expected Result:**
```json
{
  "success": false,
  "message": "Too many login attempts. Please try again in 5 minutes."
}
```

---

### 6.3 Session Security Test

**Cookie Inspection (Secure Version):**
```
Name: sid
HttpOnly: ✅ Yes
Secure: ✅ Yes
SameSite: ✅ Strict
```

**Cookie Inspection (Vulnerable Version):**
```
Name: sid
HttpOnly: ❌ No (accessible via document.cookie)
Secure: ❌ No (sent over HTTP)
SameSite: ⚠️ Lax
```

---

### 6.4 HTTPS Certificate Test

**Before mkcert:**
```
Browser Warning: "Your connection is not private"
Certificate: Self-signed (untrusted)
```

**After mkcert:**
```
Browser Status: ✅ Secure (green padlock)
Certificate: Valid until February 24, 2028
```

---

## 7. Deployment & Setup

### 7.1 Installation Steps

```bash
# 1. Clone/Navigate to project
cd securing-web-admin

# 2. Install dependencies
npm install

# 3. Generate SSL certificates
mkcert -install
mkcert -key-file certs/server.key -cert-file certs/server.crt localhost 127.0.0.1 ::1

# 4. Reset database
npm run reset-db
```

---

### 7.2 Running the Servers

**Secure Version:**
```bash
npm run start:secure
# Access: https://localhost:8443
# Credentials: admin / admin
```

**Vulnerable Version:**
```bash
npm run start:vulnerable
# Access: http://localhost:3000
# Credentials: admin / admin
```

---

### 7.3 Scripts Reference

| Script | Command | Purpose |
|--------|---------|---------|
| `start` | `node src/app.js` | Run secure version |
| `start:secure` | `node src/app.js` | Run secure version |
| `start:vulnerable` | `node src/app_vulnerable.js` | Run vulnerable version |
| `reset-db` | `node scripts/reset_db.js` | Delete databases |
| `gen-cert` | `node scripts/generate_cert.js` | Generate self-signed cert |

---

## 8. Conclusion

### 8.1 Key Achievements

✅ **Demonstrated Critical Vulnerabilities:**
- SQL Injection
- Weak Password Hashing
- Insecure Session Management
- Missing Rate Limiting

✅ **Implemented Security Best Practices:**
- Prepared Statements
- Bcrypt Hashing
- Secure Cookies
- Rate Limiting
- HTTPS with Trusted Certificates

✅ **Educational Value:**
- Side-by-side comparison
- Clear documentation
- Practical examples

---

### 8.2 Learning Outcomes

**For Developers:**
- Understanding of OWASP Top 10 vulnerabilities
- Practical implementation of security controls
- Importance of defense-in-depth

**For Security Professionals:**
- Demonstration of attack vectors
- Validation of security controls
- Testing methodologies

---

### 8.3 Future Enhancements

1. **Additional Vulnerabilities:**
   - Cross-Site Scripting (XSS)
   - Cross-Site Request Forgery (CSRF)
   - Insecure Deserialization

2. **Advanced Security Features:**
   - Two-Factor Authentication (2FA)
   - Account Lockout Policies
   - Security Audit Logging

3. **Monitoring & Alerting:**
   - Failed login attempt notifications
   - Suspicious activity detection
   - Security event dashboard

---

### 8.4 References

- **OWASP Top 10:** https://owasp.org/www-project-top-ten/
- **Node.js Security Best Practices:** https://nodejs.org/en/docs/guides/security/
- **Express.js Security:** https://expressjs.com/en/advanced/best-practice-security.html
- **Helmet.js Documentation:** https://helmetjs.github.io/
- **mkcert GitHub:** https://github.com/FiloSottile/mkcert

---

**Project Status:** ✅ Complete  
**Last Updated:** November 24, 2024  
**Version:** 1.0.0
