import React, { useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, Link, useNavigate } from 'react-router-dom';
import LoginPage from './pages/LoginPage';
import SignupPage from './pages/SignupPage';
import FormPage from './pages/FormPage';
import StudentDashboard from './pages/StudentDashboard';
import AdminDashboard from './pages/AdminDashboard';

/* ─── Theme Hook ─────────────────────────────────────── */
function useTheme() {
  const [theme, setTheme] = useState(() => localStorage.getItem('z-theme') || 'dark');
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('z-theme', theme);
  }, [theme]);
  const toggle = () => setTheme(t => t === 'dark' ? 'light' : 'dark');
  return [theme, toggle];
}

/* ─── Navbar ─────────────────────────────────────────── */
function Navbar({ theme, toggleTheme }) {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const fn = () => setScrolled(window.scrollY > 50);
    window.addEventListener('scroll', fn);
    return () => window.removeEventListener('scroll', fn);
  }, []);

  return (
    <nav className="z-navbar" style={{ boxShadow: scrolled ? '0 4px 30px rgba(0,0,0,0.3)' : 'none' }}>
      <div className="container d-flex align-items-center justify-content-between">
        <Link to="/" className="d-flex align-items-center gap-2 text-decoration-none">
          <img src="/logo.jpg" alt="ZUST" style={{ width: 38, height: 38, objectFit: 'contain' }} />
          <div>
            <div style={{ color: 'var(--z-primary)', fontFamily: 'Outfit', fontWeight: 800, fontSize: '1rem', lineHeight: 1.1 }}>ZUST Baidoa</div>
            <div style={{ color: 'var(--z-muted)', fontSize: '0.68rem', letterSpacing: '0.5px' }}>Student Evaluation 2026</div>
          </div>
        </Link>
        <div className="d-flex align-items-center gap-3">
          <Link to="/form" className="d-none d-md-inline-flex btn-z btn-sm" style={{ textDecoration: 'none' }}>
            <i className="fas fa-file-alt me-1" /> Apply Now
          </Link>
          <Link to="/login" style={{ color: 'var(--z-muted)', fontSize: '0.88rem', fontWeight: 500, textDecoration: 'none' }}>
            Sign In
          </Link>
          <button className="theme-toggle" onClick={toggleTheme} title="Toggle theme" />
        </div>
      </div>
    </nav>
  );
}

/* ─── Landing Page ───────────────────────────────────── */
function Home({ theme, toggleTheme }) {
  const faculties = [
    { icon: <i className="fa-solid fa-hospital-user text-danger"></i>, name: 'Health Sciences', color: '#ef4444', depts: 'Nursing · Midwifery · Nutrition · Public Health · Medical Lab' },
    { icon: <i className="fa-solid fa-laptop-code text-primary"></i>, name: 'Computer & Info Science', color: 'var(--z-primary)', depts: 'Information Technology' },
    { icon: <i className="fa-solid fa-chart-line text-purple-500"></i>, name: 'Business & Management', color: '#a855f7', depts: 'Public Admin · Business Admin' },
    { icon: <i className="fa-solid fa-seedling text-success"></i>, name: 'Agricultural Sciences', color: 'var(--z-success)', depts: 'Agriculture & Environment' },
  ];
  const features = [
    { icon: <i className="fa-solid fa-award text-warning"></i>, title: 'Quality Education', desc: 'Internationally recognized programs built for the modern job market.' },
    { icon: <i className="fa-solid fa-hand-holding-dollar text-success"></i>, title: 'Affordable Tuition', desc: 'Access to scholarships and flexible payment plans for all students.' },
    { icon: <i className="fa-solid fa-microscope text-info"></i>, title: 'Modern Facilities', desc: 'State-of-the-art labs, digital library, and learning resources.' },
    { icon: <i className="fa-solid fa-earth-africa text-primary"></i>, title: 'Community Impact', desc: 'Empowering Somalia\'s future leaders through higher education.' },
  ];
  const stats = [{ n: '500+', l: 'Students' }, { n: '9', l: 'Departments' }, { n: '4', l: 'Faculties' }, { n: '2013', l: 'Est. Year' }];

  return (
    <div>
      <Navbar theme={theme} toggleTheme={toggleTheme} />

      {/* HERO */}
      <section className="hero-section">
        <div className="container position-relative" style={{ zIndex: 2 }}>
          <div className="row align-items-center">
            <div className="col-lg-7 fade-in">
              <div className="hero-badge">
                <i className="fas fa-graduation-cap" /> Student Evaluation Portal 2026
              </div>
              <h1 className="hero-title">
                Zamzam University<br />
                <span>Science & Technology</span>
              </h1>
              <p className="hero-subtitle">
                Baidoa Campus — Empowering the next generation of Somali leaders<br />
                through quality education, innovation, and excellence.
              </p>
              <div className="d-flex flex-wrap gap-3 mb-5">
                <Link to="/form" className="btn-z" style={{ textDecoration: 'none' }}>
                  <i className="fas fa-rocket me-2" /> Start Evaluation
                </Link>
                <Link to="/signup" className="btn-z-outline" style={{ textDecoration: 'none' }}>
                  <i className="fas fa-user-plus me-2" /> Create Account
                </Link>
              </div>
              <div className="row g-3">
                {stats.map((s, i) => (
                  <div className="col-3" key={i}>
                    <div className="stat-card">
                      <div className="stat-number">{s.n}</div>
                      <div className="stat-label">{s.l}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div className="col-lg-5 text-center mt-5 mt-lg-0 fade-in-2">
              <img src="/logo.jpg" alt="ZUST" className="float-anim"
                style={{ width: 280, height: 280, objectFit: 'contain', filter: 'drop-shadow(0 20px 60px rgba(14,165,233,0.4))' }} />
              <div className="mt-4 glass-card d-inline-block px-4 py-3" style={{ textAlign: 'left' }}>
                <div style={{ color: 'var(--z-muted)', fontSize: '0.82rem' }}>
                  <i className="fas fa-map-marker-alt me-2" style={{ color: 'var(--z-primary)' }} />
                  Near Bakin Hotel, Baidoa, Somalia
                </div>
                <div style={{ color: 'var(--z-muted)', fontSize: '0.82rem', marginTop: 6 }}>
                  <i className="fas fa-envelope me-2" style={{ color: 'var(--z-accent)' }} />
                  Baidoa@Zust.edu.so
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FEATURES */}
      <section className="py-5" style={{ background: 'var(--z-bg)' }}>
        <div className="container py-4">
          <div className="text-center mb-5 fade-in">
            <h2 className="section-heading">Why Choose <span>Zamzam University?</span></h2>
            <p className="section-sub">World-class education tailored for Somalia's future</p>
          </div>
          <div className="row g-4">
            {features.map((f, i) => (
              <div className={`col-sm-6 col-lg-3 fade-in-${i + 1}`} key={i}>
                <div className="feature-card">
                  <div className="feature-icon-wrap">{f.icon}</div>
                  <h5 style={{ color: 'var(--z-text)', fontWeight: 700, marginBottom: 10 }}>{f.title}</h5>
                  <p style={{ color: 'var(--z-muted)', fontSize: '0.88rem', margin: 0, lineHeight: 1.7 }}>{f.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FACULTIES */}
      <section style={{ background: 'var(--z-bg-card)', padding: '80px 0' }}>
        <div className="container">
          <div className="text-center mb-5">
            <h2 className="section-heading">Available <span>Faculties</span></h2>
            <p className="section-sub">Choose your academic path from our four faculties</p>
          </div>
          <div className="row g-4">
            {faculties.map((f, i) => (
              <div className="col-md-6 col-lg-3" key={i}>
                <div className="faculty-card">
                  <div className="faculty-icon-wrap">{f.icon}</div>
                  <h6 style={{ color: 'var(--z-text)', fontWeight: 700, marginBottom: 8 }}>{f.name}</h6>
                  <p style={{ color: 'var(--z-muted)', fontSize: '0.8rem', margin: 0 }}>{f.depts}</p>
                  <div style={{ marginTop: 16, height: 3, background: f.color, borderRadius: 2, width: '40%', margin: '16px auto 0' }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section style={{ background: 'var(--z-bg)', padding: '80px 0' }}>
        <div className="container">
          <div className="text-center mb-5">
            <h2 className="section-heading">How the <span>Process Works</span></h2>
          </div>
          <div className="row g-4 justify-content-center">
            {[
              { step: '01', icon: <i className="fa-solid fa-pen-to-square text-primary"></i>, title: 'Fill the Form', desc: 'Complete the student evaluation form with your details and program interest.' },
              { step: '02', icon: <i className="fa-solid fa-clipboard-list text-accent"></i>, title: 'We Review', desc: 'Our admissions team reviews your application and evaluates your interest.' },
              { step: '03', icon: <i className="fa-solid fa-phone-volume text-success"></i>, title: 'Get Contacted', desc: 'An admissions officer contacts you to confirm your enrollment.' },
              { step: '04', icon: <i className="fa-solid fa-graduation-cap text-warning"></i>, title: 'Enroll & Begin', desc: 'Join Zamzam University and start your academic journey.' },
            ].map((s, i) => (
              <div className="col-sm-6 col-lg-3" key={i}>
                <div className="glass-card p-4 text-center h-100">
                  <div style={{ fontSize: '0.7rem', fontWeight: 800, letterSpacing: 2, color: 'var(--z-primary)', marginBottom: 12, textTransform: 'uppercase' }}>Step {s.step}</div>
                  <div className="step-icon-wrap">{s.icon}</div>
                  <h6 style={{ color: 'var(--z-text)', fontWeight: 700, marginBottom: 8 }}>{s.title}</h6>
                  <p style={{ color: 'var(--z-muted)', fontSize: '0.85rem', margin: 0, lineHeight: 1.7 }}>{s.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section style={{ background: 'linear-gradient(135deg, #0c2a4a, #0369a1)', padding: '80px 0' }}>
        <div className="container text-center">
          <h2 style={{ fontFamily: 'Outfit', fontWeight: 800, fontSize: '2.4rem', color: '#fff', marginBottom: 16 }}>
            Ready to Begin Your Journey?
          </h2>
          <p style={{ color: 'rgba(255,255,255,0.75)', marginBottom: 36, fontSize: '1.05rem' }}>
            Fill out the evaluation form today and take the first step toward your future.
          </p>
          <div className="d-flex justify-content-center gap-3 flex-wrap">
            <Link to="/form" className="btn-z" style={{ textDecoration: 'none' }}>
              <i className="fas fa-file-alt me-2" /> Start Evaluation Form
            </Link>
            <Link to="/signup" className="btn-z-accent" style={{ textDecoration: 'none' }}>
              <i className="fas fa-user-plus me-2" /> Create Account
            </Link>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer style={{ background: '#060d18', borderTop: '1px solid var(--z-border)', padding: '48px 0 24px' }}>
        <div className="container">
          <div className="row g-4 mb-4">
            <div className="col-md-4">
              <div className="d-flex align-items-center gap-2 mb-3">
                <img src="/logo.jpg" alt="ZUST" style={{ width: 40, height: 40, objectFit: 'contain' }} />
                <div>
                  <div style={{ color: '#fff', fontFamily: 'Outfit', fontWeight: 800 }}>ZUST Baidoa</div>
                  <div style={{ color: 'var(--z-muted)', fontSize: '0.72rem' }}>Zamzam Univ. of Science & Technology</div>
                </div>
              </div>
              <p style={{ color: 'var(--z-muted)', fontSize: '0.85rem', lineHeight: 1.7 }}>
                Empowering students in the South West State of Somalia with quality higher education since 2013.
              </p>
            </div>
            <div className="col-md-4">
              <h6 style={{ color: '#fff', fontWeight: 700, marginBottom: 16 }}>Quick Links</h6>
              {[
                { to: '/form', label: 'Evaluation Form' },
                { to: '/login', label: 'Student Login' },
                { to: '/signup', label: 'Create Account' },
                { to: '/admin-dashboard', label: 'Admin Panel' },
              ].map((l, i) => (
                <div key={i} style={{ marginBottom: 8 }}>
                  <Link to={l.to} style={{ color: 'var(--z-muted)', fontSize: '0.88rem', textDecoration: 'none' }}>
                    <i className="fas fa-chevron-right me-2" style={{ fontSize: '0.7rem', color: 'var(--z-primary)' }} />
                    {l.label}
                  </Link>
                </div>
              ))}
            </div>
            <div className="col-md-4">
              <h6 style={{ color: '#fff', fontWeight: 700, marginBottom: 16 }}>Contact Us</h6>
              {[
                { icon: 'fa-map-marker-alt', text: 'Near Bakin Hotel, Baidoa, SW Somalia' },
                { icon: 'fa-envelope', text: 'Baidoa@Zust.edu.so' },
                { icon: 'fa-globe', text: 'www.zustbaidoa.net' },
              ].map((c, i) => (
                <div key={i} className="d-flex gap-2 mb-2">
                  <i className={`fas ${c.icon} mt-1`} style={{ color: 'var(--z-primary)', fontSize: '0.8rem', width: 16 }} />
                  <span style={{ color: 'var(--z-muted)', fontSize: '0.85rem' }}>{c.text}</span>
                </div>
              ))}
            </div>
          </div>
          <div style={{ borderTop: '1px solid var(--z-border)', paddingTop: 20, textAlign: 'center', color: 'var(--z-muted)', fontSize: '0.82rem' }}>
            © 2026 Zamzam University of Science & Technology — Baidoa Campus. All rights reserved.
          </div>
        </div>
      </footer>
    </div>
  );
}

/* ─── App Root ───────────────────────────────────────── */
export default function App() {
  const [theme, toggleTheme] = useTheme();

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home theme={theme} toggleTheme={toggleTheme} />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/signup" element={<SignupPage />} />
        <Route path="/form" element={<FormPage />} />
        <Route path="/student-dashboard" element={<StudentDashboard theme={theme} toggleTheme={toggleTheme} />} />
        <Route path="/admin-dashboard" element={<AdminDashboard theme={theme} toggleTheme={toggleTheme} />} />
      </Routes>
    </BrowserRouter>
  );
}
