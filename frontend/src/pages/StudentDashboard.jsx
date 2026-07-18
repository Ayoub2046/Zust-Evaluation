import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { supabase } from '../supabaseClient';
import axios from 'axios';

const statusColors = { pending: 'badge-pending', reviewed: 'badge-reviewed', contacted: 'badge-contacted', enrolled: 'badge-enrolled' };
const statusIcons = { pending: 'fa-clock', reviewed: 'fa-eye', contacted: 'fa-phone', enrolled: 'fa-check-circle' };

export default function StudentDashboard({ theme, toggleTheme }) {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [submissions, setSubmissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');

  useEffect(() => {
    const stored = localStorage.getItem('z-user');
    const token = localStorage.getItem('z-token');
    if (!stored || !token) { navigate('/login'); return; }
    const u = JSON.parse(stored);
    if (u.role === 'admin' || u.role === 'staff') { navigate('/admin-dashboard'); return; }
    setUser(u);
    fetchSubmissions(token);
  }, []);

  const fetchSubmissions = async (token) => {
    try {
      const { data } = await axios.get('/api/evaluations/mine', { headers: { Authorization: `Bearer ${token}` } });
      setSubmissions(data);
    } catch (e) {
      console.error(e);
      if (e.response && e.response.status === 401) {
        localStorage.removeItem('z-token');
        localStorage.removeItem('z-user');
        navigate('/login');
      }
    } finally { 
      setLoading(false); 
    }
  };

  const logout = async () => {
    await supabase.auth.signOut();
    localStorage.removeItem('z-token');
    localStorage.removeItem('z-user');
    navigate('/');
  };

  const navItems = [
    { id: 'overview', icon: 'fa-home', label: 'Overview' },
    { id: 'submissions', icon: 'fa-file-alt', label: 'My Submissions' },
    { id: 'profile', icon: 'fa-user', label: 'My Profile' },
  ];

  if (loading) return <div style={{ minHeight: '100vh', background: 'var(--z-bg)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><div className="z-spinner" /></div>;

  return (
    <div className="admin-wrapper">
      {/* Sidebar */}
      <aside className="admin-sidebar">
        <div className="sidebar-brand">
          <div className="d-flex align-items-center gap-2">
            <img src="/logo.jpg" alt="ZUST" style={{ width: 40, height: 40, objectFit: 'contain' }} />
            <div>
              <div style={{ color: 'var(--z-text)', fontFamily: 'Outfit', fontWeight: 800, fontSize: '0.9rem' }}>Student Portal</div>
              <div style={{ color: 'var(--z-muted)', fontSize: '0.7rem' }}>ZUST Baidoa 2026</div>
            </div>
          </div>
        </div>
        <div className="sidebar-nav">
          {navItems.map(item => (
            <button key={item.id} className={`nav-item ${activeTab === item.id ? 'active' : ''}`}
              onClick={() => setActiveTab(item.id)}>
              <i className={`fas ${item.icon}`} style={{ width: 18 }} />
              {item.label}
            </button>
          ))}
          <hr style={{ borderColor: 'var(--z-border)', margin: '16px 0' }} />
          <Link to="/form" className="nav-item" style={{ textDecoration: 'none' }}>
            <i className="fas fa-plus-circle" style={{ width: 18, color: 'var(--z-accent)' }} />
            New Evaluation
          </Link>
          <Link to="/" className="nav-item" style={{ textDecoration: 'none' }}>
            <i className="fas fa-home" style={{ width: 18 }} />Back to Website
          </Link>
          <button className="nav-item mt-2" onClick={logout} style={{ color: 'var(--z-danger)' }}>
            <i className="fas fa-sign-out-alt" style={{ width: 18 }} />Logout
          </button>
        </div>
        <div style={{ padding: '16px', borderTop: '1px solid var(--z-border)' }}>
          <div style={{ fontSize: '0.75rem', color: 'var(--z-muted)' }}>Signed in as</div>
          <div style={{ fontWeight: 700, color: 'var(--z-text)', fontSize: '0.88rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{user?.full_name}</div>
        </div>
      </aside>

      {/* Main */}
      <main className="admin-content">
        {/* Topbar */}
        <div className="admin-topbar">
          <div>
            <h5 style={{ margin: 0, fontFamily: 'Outfit', fontWeight: 800, color: 'var(--z-text)' }}>
              {activeTab === 'overview' && <><i className="fa-solid fa-house-user me-2 text-primary"></i> My Dashboard</>}
              {activeTab === 'submissions' && <><i className="fa-solid fa-clipboard-list me-2 text-accent"></i> My Submissions</>}
              {activeTab === 'profile' && <><i className="fa-solid fa-circle-user me-2 text-info"></i> My Profile</>}
            </h5>
            <div style={{ fontSize: '0.78rem', color: 'var(--z-muted)', marginTop: 2 }}>Zamzam University — Student Evaluation System</div>
          </div>
          <div className="d-flex align-items-center gap-3">
            <span style={{ fontSize: '0.82rem', color: 'var(--z-muted)' }}>{theme === 'dark' ? '🌙' : '☀️'}</span>
            <button className="theme-toggle" onClick={toggleTheme} title="Toggle theme" />
          </div>
        </div>

        {/* OVERVIEW */}
        {activeTab === 'overview' && (
          <div className="fade-in">
            {/* Welcome */}
            <div className="student-header mb-4">
              <div className="row align-items-center" style={{ position: 'relative', zIndex: 1 }}>
                <div className="col-md-8">
                  <h3 style={{ fontFamily: 'Outfit', fontWeight: 900, color: '#fff', margin: 0, fontSize: '1.8rem' }}>
                    Welcome back, {user?.full_name?.split(' ')[0]}!
                  </h3>
                  <p style={{ color: 'rgba(255,255,255,0.7)', marginTop: 8, marginBottom: 0 }}>
                    Track your university application progress from your personal portal.
                  </p>
                </div>
                <div className="col-md-4 text-md-end mt-3 mt-md-0">
                  <Link to="/form" className="btn-z-accent" style={{ textDecoration: 'none' }}>
                    <i className="fas fa-plus me-2" />New Evaluation
                  </Link>
                </div>
              </div>
            </div>

            {/* KPIs */}
            <div className="row g-4 mb-4">
              {[
                { label: 'Total Submissions', val: submissions.length, icon: 'fa-file-alt', color: 'var(--z-primary)' },
                { label: 'Pending Review', val: submissions.filter(s => s.status === 'pending').length, icon: 'fa-clock', color: '#f59e0b' },
                { label: 'Contacted', val: submissions.filter(s => s.status === 'contacted').length, icon: 'fa-phone', color: '#8b5cf6' },
                { label: 'Enrolled', val: submissions.filter(s => s.status === 'enrolled').length, icon: 'fa-check-circle', color: 'var(--z-success)' },
              ].map((k, i) => (
                <div className="col-sm-6 col-xl-3" key={i}>
                  <div className="kpi-card">
                    <div className="kpi-val" style={{ color: k.color }}>{k.val}</div>
                    <div className="kpi-lbl">{k.label}</div>
                    <i className={`fas ${k.icon} kpi-icon`} />
                  </div>
                </div>
              ))}
            </div>

            {/* Recent Submissions */}
            <div className="z-table-wrap">
              <div className="d-flex justify-content-between align-items-center p-4" style={{ borderBottom: '1px solid var(--z-border)' }}>
                <h6 style={{ margin: 0, color: 'var(--z-text)', fontWeight: 700 }}>Recent Submissions</h6>
                <button className="nav-item btn-sm" onClick={() => setActiveTab('submissions')} style={{ padding: '6px 14px', borderRadius: 8, fontSize: '0.8rem', width: 'auto', background: 'rgba(14,165,233,0.1)', color: 'var(--z-primary)' }}>View All →</button>
              </div>
              <div className="table-responsive">
                <table className="z-table">
                  <thead><tr><th>Faculty</th><th>Department</th><th>Interested?</th><th>Status</th><th>Submitted</th></tr></thead>
                  <tbody>
                    {submissions.slice(0, 3).map(ev => (
                      <tr key={ev.id}>
                        <td>{ev.faculties?.name || '—'}</td>
                        <td>{ev.departments?.name || '—'}</td>
                        <td><span className={ev.wants_to_study ? 'badge-yes' : 'badge-no'}>{ev.wants_to_study ? <><i className="fa-solid fa-circle-check text-success me-1"></i> Yes</> : <><i className="fa-solid fa-circle-xmark text-danger me-1"></i> No</>}</span></td>
                        <td><span className={statusColors[ev.status] || 'badge-pending'}><i className={`fas ${statusIcons[ev.status] || 'fa-clock'} me-1`} />{ev.status}</span></td>
                        <td style={{ color: 'var(--z-muted)', fontSize: '0.82rem' }}>{new Date(ev.created_at).toLocaleDateString()}</td>
                      </tr>
                    ))}
                    {submissions.length === 0 && (
                      <tr><td colSpan={5} className="text-center py-5" style={{ color: 'var(--z-muted)' }}>
                        No submissions yet. <Link to="/form" style={{ color: 'var(--z-primary)' }}>Fill the evaluation form →</Link>
                      </td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Info Cards */}
            <div className="row g-4 mt-2">
              {[
                { icon: <i className="fa-solid fa-university text-primary fs-3"></i>, title: 'Available Faculties', desc: 'Health Sciences, Computer Science, Business, Agriculture', color: 'var(--z-primary)' },
                { icon: <i className="fa-solid fa-headset text-accent fs-3"></i>, title: 'Need Help?', desc: 'Contact: Baidoa@Zust.edu.so or visit us at Baidoa Campus', color: 'var(--z-accent)' },
              ].map((c, i) => (
                <div className="col-md-6" key={i}>
                  <div className="glass-card p-4 h-100">
                    <div style={{ fontSize: '2rem', marginBottom: 10 }}>{c.icon}</div>
                    <h6 style={{ color: 'var(--z-text)', fontWeight: 700 }}>{c.title}</h6>
                    <p style={{ color: 'var(--z-muted)', fontSize: '0.85rem', margin: 0 }}>{c.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* SUBMISSIONS */}
        {activeTab === 'submissions' && (
          <div className="fade-in">
            <div className="z-table-wrap">
              <div className="p-4" style={{ borderBottom: '1px solid var(--z-border)' }}>
                <h6 style={{ margin: 0, color: 'var(--z-text)', fontWeight: 700 }}>All My Evaluations ({submissions.length})</h6>
              </div>
              <div className="table-responsive">
                <table className="z-table">
                  <thead><tr><th>#</th><th>Faculty</th><th>Department</th><th>Shift</th><th>Interested?</th><th>Status</th><th>Date</th></tr></thead>
                  <tbody>
                    {submissions.map((ev, i) => (
                      <tr key={ev.id}>
                        <td style={{ color: 'var(--z-muted)', fontWeight: 600 }}>{i + 1}</td>
                        <td>{ev.faculties?.name || '—'}</td>
                        <td>{ev.departments?.name || '—'}</td>
                        <td style={{ textTransform: 'capitalize' }}>{ev.study_shift?.replace('_', ' ') || '—'}</td>
                        <td><span className={ev.wants_to_study ? 'badge-yes' : 'badge-no'}>{ev.wants_to_study ? <><i className="fa-solid fa-circle-check text-success me-1" />{' '}Yes</> : <><i className="fa-solid fa-circle-xmark text-danger me-1" />{' '}No</>}</span></td>
                        <td><span className={statusColors[ev.status] || 'badge-pending'}>{ev.status}</span></td>
                        <td style={{ color: 'var(--z-muted)', fontSize: '0.82rem' }}>{new Date(ev.created_at).toLocaleDateString()}</td>
                      </tr>
                    ))}
                    {submissions.length === 0 && (
                      <tr><td colSpan={7} className="text-center py-5" style={{ color: 'var(--z-muted)' }}>
                        No submissions found. <Link to="/form" style={{ color: 'var(--z-primary)' }}>Fill the evaluation form →</Link>
                      </td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* PROFILE */}
        {activeTab === 'profile' && (
          <div className="fade-in">
            <div className="glass-card p-4" style={{ maxWidth: 480 }}>
              <div className="d-flex align-items-center gap-3 mb-4">
                <div style={{ width: 64, height: 64, borderRadius: '50%', background: 'linear-gradient(135deg, var(--z-primary), #0369a1)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.6rem', color: '#fff', fontFamily: 'Outfit', fontWeight: 800 }}>
                  {user?.full_name?.[0] || 'S'}
                </div>
                <div>
                  <h5 style={{ margin: 0, color: 'var(--z-text)', fontWeight: 800 }}>{user?.full_name}</h5>
                  <span className="badge-student">{user?.role}</span>
                </div>
              </div>
              {[
                { label: 'Email Address', value: user?.email, icon: 'fa-envelope' },
                { label: 'Role', value: user?.role, icon: 'fa-shield-alt' },
                { label: 'Total Submissions', value: submissions.length, icon: 'fa-file-alt' },
              ].map((f, i) => (
                <div key={i} className="d-flex align-items-center gap-3 py-3" style={{ borderBottom: i < 2 ? '1px solid var(--z-border)' : 'none' }}>
                  <div style={{ width: 36, height: 36, borderRadius: 10, background: 'rgba(14,165,233,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--z-primary)' }}>
                    <i className={`fas ${f.icon}`} />
                  </div>
                  <div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--z-muted)', textTransform: 'uppercase', letterSpacing: 0.5 }}>{f.label}</div>
                    <div style={{ color: 'var(--z-text)', fontWeight: 600 }}>{f.value}</div>
                  </div>
                </div>
              ))}
              <div className="mt-4">
                <Link to="/form" className="btn-z w-100 text-center" style={{ textDecoration: 'none', display: 'block' }}>
                  <i className="fas fa-plus me-2" />Submit New Evaluation
                </Link>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
