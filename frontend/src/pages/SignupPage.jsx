import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';

export default function SignupPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ full_name: '', email: '', password: '', confirmPassword: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handle = e => setForm({ ...form, [e.target.name]: e.target.value });

  const submit = async e => {
    e.preventDefault();
    if (form.password !== form.confirmPassword) {
      return setError('Passwords do not match.');
    }
    if (form.password.length < 6) {
      return setError('Password must be at least 6 characters.');
    }
    setLoading(true); setError('');
    try {
      await axios.post('/api/auth/register', {
        email: form.email,
        password: form.password,
        full_name: form.full_name,
        role: 'student'
      });
      setSuccess('Account created! Please check your email to confirm, then sign in.');
    } catch (err) {
      setError(err.response?.data?.error || 'Registration failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card fade-in">
        <div className="auth-header" style={{ background: 'linear-gradient(135deg, #0c2a4a, #0ea5e9)' }}>
          <img src="/logo.jpg" alt="ZUST" style={{ width: 74, height: 74, objectFit: 'contain', marginBottom: 14 }} />
          <h2>Create Account</h2>
          <p>Join Zamzam University student portal</p>
        </div>
        <div className="auth-body">
          {error && (
            <div className="mb-4" style={{ background: 'rgba(239,68,68,0.12)', border: '1px solid rgba(239,68,68,0.3)', borderRadius: 12, padding: '12px 16px', color: '#ef4444', fontSize: '0.88rem' }}>
              <i className="fas fa-exclamation-triangle me-2" />{error}
            </div>
          )}
          {success && (
            <div className="mb-4" style={{ background: 'rgba(34,197,94,0.12)', border: '1px solid rgba(34,197,94,0.3)', borderRadius: 12, padding: '12px 16px', color: '#22c55e', fontSize: '0.88rem' }}>
              <i className="fas fa-check-circle me-2" />{success}
              <div className="mt-2"><Link to="/login" style={{ color: 'var(--z-primary)', fontWeight: 600 }}>Go to Login →</Link></div>
            </div>
          )}
          {!success && (
            <form onSubmit={submit}>
              <div className="mb-3">
                <label className="z-label">Full Name</label>
                <input name="full_name" className="z-input" placeholder="Ahmed Mohamed Ali"
                  value={form.full_name} onChange={handle} required />
              </div>
              <div className="mb-3">
                <label className="z-label">Email Address</label>
                <input name="email" type="email" className="z-input" placeholder="you@example.com"
                  value={form.email} onChange={handle} required />
              </div>
              <div className="mb-3">
                <label className="z-label">Password</label>
                <input name="password" type="password" className="z-input" placeholder="Min. 6 characters"
                  value={form.password} onChange={handle} required />
              </div>
              <div className="mb-4">
                <label className="z-label">Confirm Password</label>
                <input name="confirmPassword" type="password" className="z-input" placeholder="Re-enter password"
                  value={form.confirmPassword} onChange={handle} required />
              </div>
              <button type="submit" className="btn-z w-100" disabled={loading} style={{ border: 'none' }}>
                {loading ? <><span className="spinner-border spinner-border-sm me-2" />Creating...</> : <><i className="fas fa-user-plus me-2" />Create Account</>}
              </button>
            </form>
          )}
          <div className="text-center mt-4" style={{ color: 'var(--z-muted)', fontSize: '0.88rem' }}>
            Already have an account?{' '}
            <Link to="/login" style={{ color: 'var(--z-primary)', fontWeight: 600, textDecoration: 'none' }}>Sign in</Link>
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
