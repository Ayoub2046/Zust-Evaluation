import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';

export default function LoginPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handle = e => setForm({ ...form, [e.target.name]: e.target.value });

  const submit = async e => {
    e.preventDefault();
    setLoading(true); setError('');
    try {
      const { data } = await axios.post('/api/auth/login', form);
      localStorage.setItem('z-token', data.session.access_token);
      localStorage.setItem('z-user', JSON.stringify(data.user));
      if (data.user.role === 'admin' || data.user.role === 'staff') {
        navigate('/admin-dashboard');
      } else {
        navigate('/student-dashboard');
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Login failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card fade-in">
        <div className="auth-header">
          <img src="/logo.jpg" alt="ZUST" style={{ width: 80, height: 80, objectFit: 'contain', marginBottom: 14 }} />
          <h2>Welcome Back</h2>
          <p>Sign in to your student portal</p>
        </div>
        <div className="auth-body">
          {error && (
            <div className="mb-4" style={{ background: 'rgba(239,68,68,0.12)', border: '1px solid rgba(239,68,68,0.3)', borderRadius: 12, padding: '12px 16px', color: '#ef4444', fontSize: '0.88rem' }}>
              <i className="fas fa-exclamation-triangle me-2" />{error}
            </div>
          )}
          <form onSubmit={submit}>
            <div className="mb-3">
              <label className="z-label">Email Address</label>
              <input name="email" type="email" className="z-input" placeholder="you@example.com"
                value={form.email} onChange={handle} required />
            </div>
            <div className="mb-4">
              <label className="z-label">Password</label>
              <input name="password" type="password" className="z-input" placeholder="••••••••"
                value={form.password} onChange={handle} required />
            </div>
            <button type="submit" className="btn-z w-100" disabled={loading} style={{ border: 'none' }}>
              {loading ? <><span className="spinner-border spinner-border-sm me-2" />Signing in...</> : <><i className="fas fa-sign-in-alt me-2" />Sign In</>}
            </button>
          </form>
          <div className="text-center mt-4" style={{ color: 'var(--z-muted)', fontSize: '0.88rem' }}>
            Don't have an account?{' '}
            <Link to="/signup" style={{ color: 'var(--z-primary)', fontWeight: 600, textDecoration: 'none' }}>Create one</Link>
          </div>
          <div className="text-center mt-2">
            <Link to="/" style={{ color: 'var(--z-muted)', fontSize: '0.82rem', textDecoration: 'none' }}>
              <i className="fas fa-arrow-left me-1" />Back to Home
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
