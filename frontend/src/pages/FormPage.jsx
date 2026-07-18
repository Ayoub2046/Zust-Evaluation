import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';

const FACULTIES_DEPTS = {
  '': [],
};

const YES_REASONS = [
  { value: 'good_quality', label: 'Good Quality Education' },
  { value: 'affordable_fees', label: 'Affordable Tuition Fees' },
  { value: 'available_programs', label: 'Available Programs' },
  { value: 'good_environment', label: 'Good Learning Environment' },
  { value: 'other', label: 'Other' },
];

const NO_REASONS = [
  { value: 'prefer_another_uni', label: 'Prefer Another University' },
  { value: 'financial_reasons', label: 'Financial Constraints' },
  { value: 'no_preferred_program', label: 'No Preferred Program' },
  { value: 'not_interested', label: 'Not Currently Interested' },
  { value: 'other', label: 'Other' },
];

const SOURCES = [
  { value: 'social_media', label: 'Social Media' },
  { value: 'advertisement', label: 'Advertisement / Flyer' },
  { value: 'friends_relatives', label: 'Friends / Relatives' },
  { value: 'school_visit', label: 'School Visit' },
  { value: 'other', label: 'Other' },
];

function StepDot({ step, current }) {
  const status = step < current ? 'done' : step === current ? 'active' : 'inactive';
  return <div className={`step-dot ${status}`}>{status === 'done' ? <i className="fas fa-check" /> : step}</div>;
}

export default function FormPage() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [faculties, setFaculties] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [form, setForm] = useState({
    student_name: '', phone_number: '', school_name: '', graduation_year: '',
    date_of_visit: new Date().toISOString().split('T')[0],
    wants_to_study: true,
    yes_reasons: [], no_reasons: [], other_reason_text: '',
    faculty_id: '', department_id: '',
    study_shift: 'full_time', heard_about_source: '', comments: ''
  });

  const user = JSON.parse(localStorage.getItem('z-user') || 'null');
  const token = localStorage.getItem('z-token');

  useEffect(() => {
    axios.get('/api/faculties').then(r => setFaculties(r.data)).catch(() => {});
  }, []);

  useEffect(() => {
    if (form.faculty_id) {
      axios.get(`/api/departments?faculty_id=${form.faculty_id}`)
        .then(r => setDepartments(r.data)).catch(() => setDepartments([]));
    } else { setDepartments([]); }
  }, [form.faculty_id]);

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));
  const toggleArr = (k, v) => setForm(f => ({
    ...f, [k]: f[k].includes(v) ? f[k].filter(x => x !== v) : [...f[k], v]
  }));

  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      const headers = token ? { Authorization: `Bearer ${token}` } : {};
      await axios.post('/api/evaluations', {
        ...form,
        submitted_by: user?.id || null
      }, { headers });
      setDone(true);
    } catch (err) {
      alert(err.response?.data?.error || 'Submission failed.');
    } finally { setSubmitting(false); }
  };

  if (done) return (
    <div className="auth-page">
      <div className="auth-card fade-in text-center p-5">
        <div style={{ fontSize: '4.2rem', marginBottom: 16, color: 'var(--z-success)' }}><i className="fa-solid fa-circle-check"></i></div>
        <h3 style={{ color: 'var(--z-primary)', fontFamily: 'Outfit', fontWeight: 800, marginBottom: 12 }}>Thank You!</h3>
        <p style={{ color: 'var(--z-muted)', marginBottom: 28 }}>
          Your evaluation has been submitted successfully. Our admissions team will review it shortly.
        </p>
        <div className="d-flex gap-3 justify-content-center flex-wrap">
          <Link to="/" className="btn-z" style={{ textDecoration: 'none' }}>
            <i className="fas fa-home me-2" />Back to Home
          </Link>
          {user && (
            <Link to="/student-dashboard" className="btn-z-accent" style={{ textDecoration: 'none' }}>
              <i className="fas fa-tachometer-alt me-2" />My Dashboard
            </Link>
          )}
        </div>
      </div>
    </div>
  );

  const cardStyle = { background: 'var(--z-bg-card)', border: '1px solid var(--z-border)', borderRadius: 24, overflow: 'hidden', maxWidth: 720, margin: '0 auto', boxShadow: '0 40px 80px rgba(0,0,0,0.4)' };

  return (
    <div style={{ minHeight: '100vh', background: 'linear-gradient(135deg, rgba(15,23,42,0.92), rgba(12,42,74,0.92)), url("/bg.jpg") no-repeat center center/cover', padding: '40px 16px' }}>
      <div style={cardStyle} className="fade-in">
        {/* Header */}
        <div style={{ background: 'linear-gradient(135deg, #0c2a4a, #0369a1)', padding: '32px' }}>
          <div className="d-flex align-items-center gap-3 mb-4">
            <img src="/logo.jpg" alt="ZUST" style={{ width: 52, height: 52, objectFit: 'contain' }} />
            <div>
              <h4 style={{ color: '#fff', fontFamily: 'Outfit', fontWeight: 800, margin: 0 }}>Student Evaluation Form 2026</h4>
              <p style={{ color: 'rgba(255,255,255,0.65)', margin: 0, fontSize: '0.85rem' }}>Zamzam University — Baidoa Campus</p>
            </div>
          </div>
          {/* Step Indicator */}
          <div className="step-wrap">
            {[1, 2, 3].map(s => (
              <React.Fragment key={s}>
                <StepDot step={s} current={step} />
                {s < 3 && <div className={`step-line ${step > s ? 'done' : ''}`} />}
              </React.Fragment>
            ))}
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', color: 'rgba(255,255,255,0.6)', fontSize: '0.75rem', marginTop: 8 }}>
            <span>Personal Info</span><span>Academic Choice</span><span>Final Details</span>
          </div>
        </div>

        <div style={{ padding: 32 }}>
          {/* STEP 1: Personal */}
          {step === 1 && (
            <div className="fade-in">
              <h5 style={{ color: 'var(--z-primary)', fontWeight: 700, marginBottom: 24 }}>
                <i className="fas fa-user me-2" />Section A — Personal Information
              </h5>
              <div className="row g-3 mb-4">
                <div className="col-md-6">
                  <label className="z-label">Full Name *</label>
                  <input className="z-input" placeholder="Ahmed Mohamed Ali" value={form.student_name}
                    onChange={e => set('student_name', e.target.value)} required />
                </div>
                <div className="col-md-6">
                  <label className="z-label">Phone Number *</label>
                  <input className="z-input" placeholder="061X XXX XXXX" value={form.phone_number}
                    onChange={e => set('phone_number', e.target.value)} required />
                </div>
                <div className="col-md-6">
                  <label className="z-label">High School Name</label>
                  <input className="z-input" placeholder="Baidoa High School" value={form.school_name}
                    onChange={e => set('school_name', e.target.value)} />
                </div>
                <div className="col-md-3">
                  <label className="z-label">Graduation Year</label>
                  <input className="z-input" type="number" placeholder="2025" value={form.graduation_year}
                    onChange={e => set('graduation_year', e.target.value)} />
                </div>
                <div className="col-md-3">
                  <label className="z-label">Date of Visit</label>
                  <input className="z-input" type="date" value={form.date_of_visit}
                    onChange={e => set('date_of_visit', e.target.value)} />
                </div>
              </div>

              <h5 style={{ color: 'var(--z-primary)', fontWeight: 700, marginBottom: 16 }}>
                <i className="fas fa-heart me-2" />Section B — Interest
              </h5>
              <label className="z-label mb-3">Do you want to study at Zamzam University?</label>
              <div className="d-flex gap-3 mb-4">
                {[
                  { v: true, icon: <i className="fa-solid fa-circle-check text-success me-2"></i>, l: 'Yes, I am interested' },
                  { v: false, icon: <i className="fa-solid fa-circle-xmark text-danger me-2"></i>, l: 'No, not at this time' }
                ].map(opt => (
                  <label key={String(opt.v)} className="radio-item">
                    <input type="radio" checked={form.wants_to_study === opt.v}
                      onChange={() => set('wants_to_study', opt.v)} />
                    <span style={{ fontWeight: 600 }}>{opt.icon}{opt.l}</span>
                  </label>
                ))}
              </div>

              {form.wants_to_study && (
                <>
                  <label className="z-label mb-2">Why do you want to study here? (select all that apply)</label>
                  <div className="check-group mb-2">
                    {YES_REASONS.map(r => (
                      <label key={r.value} className="check-item">
                        <input type="checkbox" checked={form.yes_reasons.includes(r.value)}
                          onChange={() => toggleArr('yes_reasons', r.value)} />
                        {r.label}
                      </label>
                    ))}
                  </div>
                </>
              )}
              {!form.wants_to_study && (
                <>
                  <label className="z-label mb-2">Why not? (select all that apply)</label>
                  <div className="check-group mb-2">
                    {NO_REASONS.map(r => (
                      <label key={r.value} className="check-item">
                        <input type="checkbox" checked={form.no_reasons.includes(r.value)}
                          onChange={() => toggleArr('no_reasons', r.value)} />
                        {r.label}
                      </label>
                    ))}
                  </div>
                </>
              )}
              {(form.yes_reasons.includes('other') || form.no_reasons.includes('other')) && (
                <div className="mt-3">
                  <label className="z-label">Please specify (Other reason)</label>
                  <textarea className="z-textarea" rows={2} value={form.other_reason_text}
                    onChange={e => set('other_reason_text', e.target.value)} />
                </div>
              )}
            </div>
          )}

          {/* STEP 2: Academic */}
          {step === 2 && (
            <div className="fade-in">
              <h5 style={{ color: 'var(--z-primary)', fontWeight: 700, marginBottom: 24 }}>
                <i className="fas fa-university me-2" />Section C — Academic Choice
              </h5>
              <div className="row g-3">
                <div className="col-md-6">
                  <label className="z-label">Preferred Faculty</label>
                  <select className="z-select" value={form.faculty_id} onChange={e => { set('faculty_id', e.target.value); set('department_id', ''); }}>
                    <option value="">— Select Faculty —</option>
                    {faculties.map(f => <option key={f.id} value={f.id}>{f.name}</option>)}
                  </select>
                </div>
                <div className="col-md-6">
                  <label className="z-label">Preferred Department</label>
                  <select className="z-select" value={form.department_id} onChange={e => set('department_id', e.target.value)} disabled={!form.faculty_id}>
                    <option value="">— Select Department —</option>
                    {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                  </select>
                </div>
              </div>
              {faculties.length === 0 && (
                <div className="mt-3" style={{ background: 'rgba(245,158,11,0.1)', border: '1px solid rgba(245,158,11,0.3)', borderRadius: 10, padding: '10px 14px', color: '#f59e0b', fontSize: '0.82rem' }}>
                  <i className="fas fa-info-circle me-2" />Faculties are loading from the database. If empty, contact the admin.
                </div>
              )}
            </div>
          )}

          {/* STEP 3: Final */}
          {step === 3 && (
            <div className="fade-in">
              <h5 style={{ color: 'var(--z-primary)', fontWeight: 700, marginBottom: 24 }}>
                <i className="fas fa-clock me-2" />Section D — Study Preference & Discovery
              </h5>
              <div className="row g-3 mb-4">
                <div className="col-12">
                  <label className="z-label mb-2">Preferred Study Shift</label>
                  <div className="d-flex gap-3">
                    {[
                      { v: 'full_time', icon: <i className="fa-solid fa-sun text-warning me-2"></i>, l: 'Full Time' },
                      { v: 'part_time', icon: <i className="fa-solid fa-moon text-accent me-2"></i>, l: 'Part Time' }
                    ].map(opt => (
                      <label key={opt.v} className="radio-item">
                        <input type="radio" checked={form.study_shift === opt.v}
                          onChange={() => set('study_shift', opt.v)} />
                        <span style={{ fontWeight: 600 }}>{opt.icon}{opt.l}</span>
                      </label>
                    ))}
                  </div>
                </div>
                <div className="col-md-6">
                  <label className="z-label">How did you hear about ZUST?</label>
                  <select className="z-select" value={form.heard_about_source} onChange={e => set('heard_about_source', e.target.value)}>
                    <option value="">— Select Source —</option>
                    {SOURCES.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
                  </select>
                </div>
              </div>

              <h5 style={{ color: 'var(--z-primary)', fontWeight: 700, marginBottom: 16 }}>
                <i className="fas fa-comment me-2" />Section F — Comments
              </h5>
              <textarea className="z-textarea" rows={4} placeholder="Any suggestions, questions, or comments for the university..."
                value={form.comments} onChange={e => set('comments', e.target.value)} />

              {/* Summary */}
              <div className="mt-4 p-4" style={{ background: 'var(--z-bg-card2)', borderRadius: 14, border: '1px solid var(--z-border)' }}>
                <h6 style={{ color: 'var(--z-muted)', fontWeight: 700, fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 12 }}>Review Summary</h6>
                <div className="row g-2" style={{ fontSize: '0.88rem' }}>
                  {[
                    ['Name', form.student_name], ['Phone', form.phone_number],
                    ['School', form.school_name || '—'], ['Grad. Year', form.graduation_year || '—'],
                    ['Interested?', form.wants_to_study ? <><i className="fa-solid fa-circle-check text-success me-1"></i> Yes</> : <><i className="fa-solid fa-circle-xmark text-danger me-1"></i> No</>],
                    ['Shift', form.study_shift === 'full_time' ? 'Full Time' : 'Part Time'],
                  ].map(([k, v]) => (
                    <div className="col-6" key={k}>
                      <span style={{ color: 'var(--z-muted)', fontSize: '0.78rem' }}>{k}</span>
                      <div style={{ color: 'var(--z-text)', fontWeight: 600 }}>{v}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Navigation */}
          <div className="d-flex justify-content-between mt-4">
            {step > 1 ? (
              <button className="btn-z-outline" onClick={() => setStep(s => s - 1)}
                style={{ background: 'transparent', color: 'var(--z-muted)', borderColor: 'var(--z-border)' }}>
                <i className="fas fa-arrow-left me-2" />Back
              </button>
            ) : (
              <Link to="/" style={{ color: 'var(--z-muted)', textDecoration: 'none', alignSelf: 'center', fontSize: '0.88rem' }}>
                <i className="fas fa-arrow-left me-1" />Home
              </Link>
            )}
            {step < 3 ? (
              <button className="btn-z" onClick={() => {
                if (step === 1 && (!form.student_name || !form.phone_number)) {
                  return alert('Please fill in your name and phone number.');
                }
                setStep(s => s + 1);
              }} style={{ border: 'none' }}>
                Next <i className="fas fa-arrow-right ms-2" />
              </button>
            ) : (
              <button className="btn-z-accent" onClick={handleSubmit} disabled={submitting} style={{ border: 'none' }}>
                {submitting ? <><span className="spinner-border spinner-border-sm me-2" />Submitting...</> : <><i className="fas fa-paper-plane me-2" />Submit Evaluation</>}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
