import React, { useState } from 'react';
import { api } from '../services/api';
import { useApp } from '../context/AppContext';

export default function LoginPage() {
  const { loginSuccess, alertToast } = useApp();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      const data = await api.login(username.trim(), password);
      if (data.success && data.token) {
        setUsername('');
        setPassword('');
        await loginSuccess(data);
      } else {
        setError('Invalid username or password. Please try again.');
        setPassword('');
      }
    } catch (err) {
      if (err.status === 401 || err.status === 400) {
        setError('Invalid username or password. Please try again.');
        setPassword('');
      } else {
        alertToast('⚠️ Server connection error.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div id="login-container" className="login-container">
      <div className="login-card">
        <div className="login-header">
          <div className="login-logo-wrapper">
            <svg viewBox="0 0 100 100" className="login-brand-icon">
              <path
                d="M50 15 C35 35 15 45 15 65 C15 80 30 85 50 85 C70 85 85 80 85 65 C85 45 65 35 50 15 Z"
                fill="none"
                stroke="#FF9933"
                strokeWidth="4"
              />
              <path
                d="M50 35 C42 48 28 55 28 68 C28 75 36 78 50 78 C64 78 72 75 72 68 C72 55 58 48 50 35 Z"
                fill="#138808"
                opacity="0.15"
              />
              <path
                d="M50 40 C44 50 35 55 35 68 C35 73 40 75 50 75 C60 75 65 73 65 68 C65 50 56 50 50 40 Z"
                fill="#FF9933"
                opacity="0.3"
              />
              <circle cx="50" cy="65" r="8" fill="#003366" />
            </svg>
          </div>
          <h2 className="login-title">VIDYASETU</h2>
          <span className="login-subtitle">DIGITAL CAMPUS</span>
          <p className="login-welcome-text">Sign in to access school administration panel</p>
        </div>
        <form id="login-form" className="login-form" onSubmit={handleSubmit}>
          <div className="form-group-login">
            <label htmlFor="login-username">Username or Email</label>
            <div className="input-wrapper-login">
              <span className="input-icon-login">👤</span>
              <input
                type="text"
                id="login-username"
                required
                placeholder="Enter admin username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
              />
            </div>
          </div>
          <div className="form-group-login">
            <label htmlFor="login-password">Password</label>
            <div className="input-wrapper-login">
              <span className="input-icon-login">🔒</span>
              <input
                type="password"
                id="login-password"
                required
                placeholder="Enter admin password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
          </div>
          {error && (
            <div id="login-error-msg" className="login-error" role="alert">
              ⚠️ {error}
            </div>
          )}
          <button type="submit" className="btn-login-submit" disabled={submitting}>
            {submitting ? 'Signing in...' : 'Login 🚪'}
          </button>
        </form>
      </div>
    </div>
  );
}
