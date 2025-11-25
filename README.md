# Securing Web Admin Interfaces — Project Report

This repository demonstrates the security hardening of a web-based administrative interface. It provides two versions of the application:
1.  **Vulnerable Version**: Contains common security flaws (SQL Injection, Weak Sessions, No SSL, etc.).
2.  **Secure Version**: Implements best practices (HTTPS, Secure Cookies, Input Validation, Rate Limiting).

## Quick Start

### 1. Install Dependencies
```powershell
npm install
```

### 2. Generate Certificates (For Secure Version)
```powershell
npm run gen-cert
```

### 3. Run the Application

**Option A: Run Vulnerable Version (Port 3000)**
```powershell
npm run start:vulnerable
```
*Access at: http://localhost:3000*

**Option B: Run Secure Version (Port 8443)**
```powershell
npm run start:secure
```
*Access at: https://localhost:8443*

## Project Structure

- `src/app_vulnerable.js`: Entry point for the vulnerable application.
- `src/auth_vulnerable.js`: Vulnerable authentication logic (SQLi, Weak Hashing).
- `src/app.js`: Entry point for the secure application.
- `src/auth.js`: Secure authentication logic (Bcrypt, Prepared Statements).
- `public/`: Static assets (CSS, JS).
- `views/`: HTML templates.

## Key Features & Comparison

| Feature | Vulnerable Version | Secure Version |
| :--- | :--- | :--- |
| **Protocol** | HTTP (Unencrypted) | HTTPS (TLS 1.2/1.3) |
| **Authentication** | SQL Injection Vulnerable | Prepared Statements |
| **Password Storage** | Weak (MD5) | Strong (Bcrypt) |
| **Session Cookies** | Insecure (Exposed to JS) | Secure, HttpOnly, SameSite |
| **Headers** | None | Helmet (HSTS, X-Frame, etc.) |
| **Rate Limiting** | None | Express-Rate-Limit |

## Dashboard Features

The dashboard includes a "Security Status" panel that dynamically updates based on the version you are running. It displays:
- **Session ID**: Masked in secure mode, visible in vulnerable mode (via API).
- **Cookie Flags**: Shows the status of `HttpOnly`, `Secure`, and `SameSite`.
- **Protocol**: Indicates if the connection is encrypted.

## Lab Guide

For detailed instructions on how to exploit the vulnerable version and verify the fixes in the secure version, please refer to [LAB_GUIDE.md](LAB_GUIDE.md).
