import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { supabase } from '../supabaseClient';

const statusColors = {
  pending: 'badge-pending',
  reviewed: 'badge-reviewed',
  contacted: 'badge-contacted',
  enrolled: 'badge-enrolled'
};

export default function AdminDashboard({ theme, toggleTheme }) {
  const navigate = useNavigate();
  const [adminUser, setAdminUser] = useState(null);
  const [activeMenu, setActiveMenu] = useState('overview');
  const [loading, setLoading] = useState(true);

  // States
  const [stats, setStats] = useState({
    total: 0, registeredStudents: 0, interested: 0, notInterested: 0, conversionRate: 0,
    breakdowns: { shifts: { full_time: 0, part_time: 0 }, sources: {}, statuses: {}, faculties: {}, departments: {} }
  });
  const [chartData, setChartData] = useState([]);
  const [monthlyData, setMonthlyData] = useState([]);
  const [yearlyData, setYearlyData] = useState([]);
  const [evaluations, setEvaluations] = useState([]);
  const [evaluationsTotal, setEvaluationsTotal] = useState(0);
  const [faculties, setFaculties] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [users, setUsers] = useState([]);
  const [recycleBin, setRecycleBin] = useState([]);
  const [activityLogs, setActivityLogs] = useState([]);
  const [schoolsData, setSchoolsData] = useState({ schools: [], topThree: [] });
  const [studentsList, setStudentsList] = useState([]);
  const [studentsTotal, setStudentsTotal] = useState(0);

  // Filter States for Students
  const [stuFilterFaculty, setStuFilterFaculty] = useState('');
  const [stuFilterShift, setStuFilterShift] = useState('');
  const [stuFilterSchool, setStuFilterSchool] = useState('');
  const [stuSearch, setStuSearch] = useState('');

  // Student Edit Modal
  const [showStudentModal, setShowStudentModal] = useState(false);
  const [editStudent, setEditStudent] = useState({ id: '', name: '', phone_number: '', graduation_year: '', school_id: '' });
  const [schoolsOptions, setSchoolsOptions] = useState([]);

  // Filter States for Evaluations
  const [filterFaculty, setFilterFaculty] = useState('');
  const [filterDept, setFilterDept] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterShift, setFilterShift] = useState('');
  const [filterInterest, setFilterInterest] = useState('');
  const [filterSchool, setFilterSchool] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  // Excel Import States
  const [showImportModal, setShowImportModal] = useState(false);
  const [importFile, setImportFile] = useState(null);
  const [importing, setImporting] = useState(false);
  const [importResult, setImportResult] = useState(null);

  // CRUD Modal states
  const [showModal, setShowModal] = useState(false);
  const [modalType, setModalType] = useState(''); // 'faculty', 'department'
  const [modalMode, setModalMode] = useState('add'); // 'add', 'edit'
  const [modalData, setModalData] = useState({ id: '', name: '', faculty_id: '' });

  // Add User Modal
  const [showAddUserModal, setShowAddUserModal] = useState(false);
  const [newUser, setNewUser] = useState({ full_name: '', email: '', password: '', role: 'admin' });
  const [addingUser, setAddingUser] = useState(false);

  // Edit User Modal
  const [showEditUserModal, setShowEditUserModal] = useState(false);
  const [editUser, setEditUser] = useState({ id: '', full_name: '', email: '', role: 'student' });

  // Load Auth
  useEffect(() => {
    const stored = localStorage.getItem('z-user');
    const token = localStorage.getItem('z-token');
    if (!stored || !token) {
      navigate('/login');
      return;
    }
    const u = JSON.parse(stored);
    if (u.role !== 'admin' && u.role !== 'staff') {
      navigate('/student-dashboard');
      return;
    }
    setAdminUser(u);
    loadAllData();
  }, []);

  const getHeaders = () => {
    const token = localStorage.getItem('z-token');
    return { headers: { Authorization: `Bearer ${token}` } };
  };

  const loadAllData = async () => {
    setLoading(true);
    try {
      const headers = getHeaders();
      const [statsRes, evalsRes, facsRes, deptsRes, usersRes, binRes, logsRes, schoolsRes, studentsRes, chartRes, monthlyRes, yearlyRes] = await Promise.all([
        axios.get('/api/admin/stats', headers),
        axios.get('/api/admin/evaluations', headers),
        axios.get('/api/faculties', headers),
        axios.get('/api/departments', headers),
        axios.get('/api/admin/users', headers),
        axios.get('/api/admin/recycle-bin', headers),
        axios.get('/api/admin/logs', headers),
        axios.get('/api/admin/schools', headers),
        axios.get('/api/admin/students', headers),
        axios.get('/api/admin/chart-data', headers),
        axios.get('/api/admin/chart-monthly', headers),
        axios.get('/api/admin/chart-yearly', headers)
      ]);

      setStats(statsRes.data);
      setChartData(chartRes.data);
      setMonthlyData(monthlyRes.data || []);
      setYearlyData(yearlyRes.data || []);
      const evalsData = evalsRes.data.data || evalsRes.data;
      setEvaluations(Array.isArray(evalsData) ? evalsData : []);
      setEvaluationsTotal(evalsRes.data.total || evalsData.length || 0);
      setFaculties(facsRes.data);
      setDepartments(deptsRes.data);
      setUsers(usersRes.data);
      setRecycleBin(binRes.data);
      setActivityLogs(logsRes.data);
      setSchoolsData(schoolsRes.data);
      const studentsData = studentsRes.data?.students || studentsRes.data || [];
      setStudentsList(Array.isArray(studentsData) ? studentsData : []);
      setStudentsTotal(studentsRes.data?.total || 0);
    } catch (err) {
      console.error("Error fetching admin data:", err);
      if (err.response && err.response.status === 401) {
        localStorage.removeItem('z-token');
        localStorage.removeItem('z-user');
        navigate('/login');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    localStorage.removeItem('z-token');
    localStorage.removeItem('z-user');
    navigate('/');
  };

  // Status Change
  const handleStatusChange = async (id, newStatus) => {
    try {
      await axios.put(`/api/admin/evaluations/${id}/status`, { status: newStatus }, getHeaders());
      loadAllData();
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to update status.');
    }
  };

  // Soft Delete
  const handleSoftDeleteEvaluation = async (id) => {
    if (!window.confirm("Are you sure you want to soft-delete this evaluation? It will go to the Recycle Bin.")) return;
    try {
      await axios.delete(`/api/evaluations/${id}`, getHeaders());
      loadAllData();
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to delete.');
    }
  };

  // Delete All Evaluations → permanently delete evaluations + students → database empty
  const handleDeleteAllEvaluations = async () => {
    if (!window.confirm("⚠️ CRITICAL: This will permanently delete ALL evaluations and student data.\nOnly schools, faculties and departments will be preserved.\n\nAre you sure?")) return;
    const confirm2 = window.prompt('Type DELETE to confirm:');
    if (confirm2 !== 'DELETE') { alert('Delete cancelled.'); return; }
    try {
      const res = await axios.delete('/api/admin/evaluations/delete-all', getHeaders());
      alert(res.data?.message || 'All data permanently deleted.');
      loadAllData();
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to delete all evaluations.');
    }
  };

  // Purge All Recycle Bin items permanently
  const handlePurgeAllRecycleBin = async () => {
    if (!window.confirm("CRITICAL WARNING: Are you sure you want to permanently delete ALL items in the Recycle Bin? This action CANNOT be undone.")) return;
    try {
      await axios.delete('/api/admin/recycle-bin/purge-all', getHeaders());
      alert("Recycle bin cleared successfully.");
      loadAllData();
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to purge all items.');
    }
  };

  // Clear EVERYTHING from DB (evaluations, faculties, departments, logs) — keeps admin user
  const handleResetAll = async () => {
    if (!window.confirm("⚠️ This will permanently delete ALL evaluations, faculties, departments and logs.\nYour admin account will be preserved.\n\nAre you sure?")) return;
    const confirm2 = window.prompt('Type CLEAR to confirm:');
    if (confirm2 !== 'CLEAR') { alert('Reset cancelled.'); return; }
    try {
      await axios.delete('/api/admin/reset-all', getHeaders());
      alert('Database cleared. You can now import your Excel file.');
      loadAllData();
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to reset database.');
    }
  };

  // Restore Item
  const handleRestore = async (id, type) => {
    try {
      await axios.patch(`/api/admin/recycle-bin/${id}/restore?type=${type}`, {}, getHeaders());
      loadAllData();
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to restore.');
    }
  };

  // Purge Item
  const handlePurge = async (id, type) => {
    if (!window.confirm(`WARNING: Are you sure you want to permanently purge this ${type}? This action CANNOT be undone.`)) return;
    try {
      await axios.delete(`/api/admin/recycle-bin/${id}/purge?type=${type}`, getHeaders());
      loadAllData();
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to purge.');
    }
  };

  // Promote/Demote User Role
  const handleRoleChange = async (userId, newRole) => {
    try {
      await axios.put(`/api/admin/users/${userId}/role`, { role: newRole }, getHeaders());
      loadAllData();
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to change role.');
    }
  };

  // Deactivate User Account
  const handleDeactivateUser = async (userId) => {
    if (!window.confirm("Are you sure you want to disable this account? The student/staff will not be able to log in.")) return;
    try {
      await axios.delete(`/api/admin/users/${userId}`, getHeaders());
      loadAllData();
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to deactivate.');
    }
  };

  // Add New User
  const handleAddUser = async (e) => {
    e.preventDefault();
    if (newUser.password.length < 6) return alert('Password must be at least 6 characters.');
    setAddingUser(true);
    try {
      await axios.post('/api/admin/users', newUser, getHeaders());
      setShowAddUserModal(false);
      setNewUser({ full_name: '', email: '', password: '', role: 'admin' });
      loadAllData();
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to create user.');
    } finally {
      setAddingUser(false);
    }
  };

  // Edit User
  const handleOpenEditUser = (user) => {
    setEditUser({ id: user.id, full_name: user.full_name, email: user.email, role: user.role });
    setShowEditUserModal(true);
  };

  const handleUpdateUser = async (e) => {
    e.preventDefault();
    try {
      await axios.put(`/api/admin/users/${editUser.id}`, editUser, getHeaders());
      setShowEditUserModal(false);
      loadAllData();
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to update user.');
    }
  };

  // Delete user (hard delete)
  const handleDeleteUser = async (id, name) => {
    if (!window.confirm(`Permanently delete user "${name}"? This action cannot be undone.`)) return;
    try {
      await axios.delete(`/api/admin/users/${id}`, getHeaders());
      loadAllData();
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to delete user.');
    }
  };

  // Save Faculty / Department (CRUD Modal)
  const handleSaveModal = async (e) => {
    e.preventDefault();
    try {
      const headers = getHeaders();
      if (modalType === 'faculty') {
        if (modalMode === 'add') {
          await axios.post('/api/faculties', { name: modalData.name }, headers);
        } else {
          await axios.put(`/api/faculties/${modalData.id}`, { name: modalData.name }, headers);
        }
      } else {
        if (modalMode === 'add') {
          await axios.post('/api/departments', { name: modalData.name, faculty_id: modalData.faculty_id }, headers);
        } else {
          await axios.put(`/api/departments/${modalData.id}`, { name: modalData.name, faculty_id: modalData.faculty_id }, headers);
        }
      }
      setShowModal(false);
      loadAllData();
    } catch (err) {
      alert(err.response?.data?.error || 'Validation or Server Error occurred.');
    }
  };

  const openCRUDModal = (type, mode, item = null) => {
    setModalType(type);
    setModalMode(mode);
    if (item) {
      setModalData({ id: item.id, name: item.name, faculty_id: item.faculty_id || '' });
    } else {
      setModalData({ id: '', name: '', faculty_id: faculties[0]?.id || '' });
    }
    setShowModal(true);
  };

  // Delete Faculty/Department Soft
  const handleSoftDeleteFaculty = async (id) => {
    if (!window.confirm("Delete Faculty? This soft-deletes the faculty and all its associated departments.")) return;
    try {
      await axios.delete(`/api/faculties/${id}`, getHeaders());
      loadAllData();
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to delete.');
    }
  };

  const handleSoftDeleteDept = async (id) => {
    if (!window.confirm("Delete Department?")) return;
    try {
      await axios.delete(`/api/departments/${id}`, getHeaders());
      loadAllData();
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to delete.');
    }
  };

  // CSV Export
  const exportToCSV = () => {
    const filteredEvals = getFilteredEvaluations();
    if (filteredEvals.length === 0) return alert("No evaluations to export.");

    let csvContent = "data:text/csv;charset=utf-8,";
    csvContent += "Student Name,Phone Number,School Name,Graduation Year,Date of Visit,Wants to Study,Faculty,Department,Study Shift,Attribution,Status,Comments\n";

    filteredEvals.forEach(ev => {
      const row = [
        `"${ev.student_name || ''}"`,
        `"${ev.phone_number || ''}"`,
        `"${ev.school_name || ''}"`,
        ev.graduation_year || '',
        ev.date_of_visit || '',
        ev.wants_to_study ? "Yes" : "No",
        `"${ev.faculties?.name || ''}"`,
        `"${ev.departments?.name || ''}"`,
        ev.study_shift || '',
        `"${ev.heard_about_source || ''}"`,
        ev.status || '',
        `"${(ev.comments || '').replace(/"/g, '""')}"`
      ].join(",");
      csvContent += row + "\n";
    });

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `ZUST_Evaluations_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Excel Upload Handler
  const handleImportExcel = async (e) => {
    e.preventDefault();
    if (!importFile) return alert("Please select an Excel file first.");

    const formData = new FormData();
    formData.append('file', importFile);

    setImporting(true);
    setImportResult(null);

    try {
      const headers = getHeaders();
      const res = await axios.post('/api/admin/import/excel', formData, {
        headers: {
          ...headers.headers,
          'Content-Type': 'multipart/form-data'
        }
      });
      setImportResult({ success: true, message: res.data.message, details: res.data });
      loadAllData();
    } catch (err) {
      setImportResult({ success: false, message: err.response?.data?.error || "Failed to import Excel." });
    } finally {
      setImporting(false);
    }
  };

  // Filtering Logic
  const getFilteredEvaluations = () => {
    return evaluations.filter(ev => {
      if (filterFaculty && ev.faculty_id !== filterFaculty) return false;
      if (filterDept && ev.department_id !== filterDept) return false;
      if (filterStatus && ev.status !== filterStatus) return false;
      if (filterShift && ev.study_shift !== filterShift) return false;
      if (filterInterest && String(ev.wants_to_study) !== filterInterest) return false;
      if (filterSchool && ev.school_name !== filterSchool) return false;

      if (searchQuery.trim() !== '') {
        const query = searchQuery.toLowerCase();
        const name = (ev.student_name || '').toLowerCase();
        const phone = ev.phone_number || '';
        const school = (ev.school_name || '').toLowerCase();
        if (!name.includes(query) && !phone.includes(query) && !school.includes(query)) return false;
      }
      return true;
    });
  };

  const filteredEvals = getFilteredEvaluations();

  // ---- Student Functions ----
  const getFilteredStudents = () => {
    return studentsList.filter(st => {
      if (stuFilterFaculty && st.faculty_id !== stuFilterFaculty) return false;
      if (stuFilterShift && st.study_shift !== stuFilterShift) return false;
      if (stuFilterSchool && st.school_name !== stuFilterSchool) return false;
      if (stuSearch.trim() !== '') {
        const q = stuSearch.toLowerCase();
        const name = (st.name || '').toLowerCase();
        const phone = st.phone_number || '';
        if (!name.includes(q) && !phone.includes(q)) return false;
      }
      return true;
    });
  };

  const handleEditStudent = async (student) => {
    setEditStudent({
      id: student.id,
      name: student.name || '',
      phone_number: student.phone_number || '',
      graduation_year: student.graduation_year || '',
      school_id: student.school_id || ''
    });
    try {
      const res = await axios.get('/api/admin/schools-table', getHeaders());
      setSchoolsOptions(Array.isArray(res.data) ? res.data : []);
    } catch (e) { setSchoolsOptions([]); }
    setShowStudentModal(true);
  };

  const handleSaveStudent = async (e) => {
    e.preventDefault();
    try {
      await axios.put(`/api/admin/students/${editStudent.id}`, editStudent, getHeaders());
      setShowStudentModal(false);
      loadAllData();
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to update student.');
    }
  };

  const handleDeleteStudent = async (id, name) => {
    if (!window.confirm(`Are you sure you want to delete student "${name}"?`)) return;
    try {
      await axios.delete(`/api/admin/students/${id}`, getHeaders());
      loadAllData();
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to delete student.');
    }
  };
  const filteredStudents = getFilteredStudents();

  // ---- End Student Functions ----

  // CSV Data Export Handler
  const handleExportData = () => {
    if (!evaluations || evaluations.length === 0) {
      alert("No data available to export.");
      return;
    }
    const headers = ["Student Name", "Phone Number", "Secondary School", "Graduation Year", "Wants to Study", "Comments", "Shift", "Status"];
    const csvRows = [headers.join(",")];
    
    evaluations.forEach(ev => {
      const row = [
        `"${(ev.student_name || '').replace(/"/g, '""')}"`,
        `"${(ev.phone_number || '').replace(/"/g, '""')}"`,
        `"${(ev.school_name || '').replace(/"/g, '""')}"`,
        ev.graduation_year || '',
        ev.wants_to_study ? "Yes" : "No",
        `"${((ev.yes_reasons || ev.no_reasons || []).join('; ') || '').replace(/"/g, '""')}"`,
        ev.study_shift || '',
        ev.status || ''
      ];
      csvRows.push(row.join(","));
    });

    const csvBlob = new Blob([csvRows.join("\n")], { type: 'text/csv;charset=utf-8;' });
    const blobUrl = URL.createObjectURL(csvBlob);
    const link = document.createElement("a");
    link.setAttribute("href", blobUrl);
    link.setAttribute("download", `ZUST_Student_Evaluations_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Sidebar Menu Configuration exactly matching screenshot
  const menuItems = [
    { id: 'overview', icon: 'fa-tachometer-alt', label: 'Dashboard' },
    { id: 'students', icon: 'fa-list-alt', label: 'Evaluations' },
    { id: 'students_list', icon: 'fa-user-graduate', label: 'Students' },
    { id: 'schools', icon: 'fa-school', label: 'Schools' },
    { id: 'faculties', icon: 'fa-university', label: 'Faculties' },
    { id: 'departments', icon: 'fa-building', label: 'Departments' },
    { id: 'users', icon: 'fa-user-cog', label: 'User Management' },
    { id: 'recycle_bin', icon: 'fa-trash-can', label: 'Recycle Bin' },
    { id: 'activity_log', icon: 'fa-chart-bar', label: 'Audit Logs' },
    { id: 'import_data', icon: 'fa-cloud-upload-alt', label: 'Import Data', isAction: true },
    { id: 'export_data', icon: 'fa-download', label: 'Export Data', isAction: true }
  ];

  if (loading) return <div style={{ minHeight: '100vh', background: 'var(--z-bg)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><div className="z-spinner" /></div>;

  // Custom tooltips styling injected inline
  const CustomStyleBlock = () => (
    <style>{`
      .dept-row:hover .dept-progress-bar {
        background-color: #0369a1 !important;
      }
      .dept-row:hover .dept-tooltip {
        display: block !important;
      }
      .badge-connected-dot {
        width: 8px;
        height: 8px;
        background-color: #10b981;
        border-radius: 50%;
        display: inline-block;
        box-shadow: 0 0 8px #10b981;
        animation: pulse-green 2s infinite;
      }
      @keyframes pulse-green {
        0% { transform: scale(0.95); box-shadow: 0 0 0 0 rgba(16, 185, 129, 0.7); }
        70% { transform: scale(1); box-shadow: 0 0 0 6px rgba(16, 185, 129, 0); }
        100% { transform: scale(0.95); box-shadow: 0 0 0 0 rgba(16, 185, 129, 0); }
      }
    `}</style>
  );

  // Use stats from the database directly, with no fake fallback mock data
  const displayStats = stats;

  // Pie chart conic gradient generator for traffic sources
  const colors = ['#0284c7', '#0d9488', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];
  const sourcesData = displayStats.total > 0 ? Object.entries(displayStats.breakdowns.sources || {}) : [];
  let accumulated = 0;
  const gradientParts = sourcesData.map(([src, count], idx) => {
    const pct = displayStats.total ? (count / displayStats.total) * 100 : 0;
    const start = accumulated;
    accumulated += pct;
    return `${colors[idx % colors.length]} ${start}% ${accumulated}%`;
  });
  const conicBg = displayStats.total > 0 && gradientParts.length > 0 
    ? `conic-gradient(${gradientParts.join(', ')})` 
    : (theme === 'dark' ? 'var(--z-bg-card2)' : '#e2e8f0');

  const pctInterested = displayStats.total ? Math.round((displayStats.interested / displayStats.total) * 100) : 0;
  const pctNotInterested = displayStats.total ? Math.round((displayStats.notInterested / displayStats.total) * 100) : 0;
  const interestConic = displayStats.total > 0
    ? `conic-gradient(#0284c7 0% ${pctInterested}%, #ef4444 ${pctInterested}% ${pctInterested + pctNotInterested}%, ${theme === 'dark' ? 'var(--z-bg-card2)' : '#cbd5e1'} ${pctInterested + pctNotInterested}% 100%)`
    : (theme === 'dark' ? 'var(--z-bg-card2)' : '#e2e8f0');

  return (
    <div className="admin-wrapper" style={{ background: 'var(--z-bg)' }}>
      <CustomStyleBlock />
      {/* SIDEBAR */}
      <aside className="admin-sidebar" style={{ background: 'var(--z-bg-card)', borderRight: '1px solid var(--z-border)' }}>
        <div className="sidebar-brand" style={{ borderBottom: '1px solid var(--z-border)' }}>
          <div className="d-flex align-items-center gap-2">
            <img src="/logo.jpg" alt="ZUST" style={{ width: 44, height: 44, objectFit: 'contain', borderRadius: 8 }} />
            <div>
              <div style={{ color: 'var(--z-text)', fontFamily: 'Outfit', fontWeight: 800, fontSize: '0.9rem', lineHeight: '1.2' }}>ZAMZAM UNIVERSITY</div>
              <div style={{ color: 'var(--z-muted)', fontSize: '0.68rem', fontWeight: 500, letterSpacing: '0.2px' }}>OF SCIENCE & TECHNOLOGY</div>
            </div>
          </div>
        </div>

        <div className="sidebar-nav">
          {menuItems.map(item => (
            <button
              key={item.id}
              className={`nav-item ${activeMenu === item.id ? 'active' : ''}`}
              style={{
                color: activeMenu === item.id ? 'var(--z-primary)' : 'var(--z-muted)',
                fontWeight: activeMenu === item.id ? '700' : '500',
                background: activeMenu === item.id ? 'var(--z-bg-card2)' : 'transparent',
                borderRadius: '8px',
                borderTop: 'none',
                borderRight: 'none',
                borderBottom: 'none',
                borderLeft: activeMenu === item.id ? '4px solid var(--z-primary)' : 'none',
                padding: '12px 16px',
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                width: '100%',
                textAlign: 'left'
              }}
              onClick={() => {
                if (item.isAction) {
                  if (item.id === 'import_data') { setShowImportModal(true); setImportResult(null); }
                  if (item.id === 'export_data') { handleExportData(); }
                } else {
                  setActiveMenu(item.id);
                }
              }}
            >
              <i className={`fas ${item.icon}`} style={{ width: 20, color: activeMenu === item.id ? 'var(--z-primary)' : 'var(--z-muted)' }} />
              {item.label}
              {item.id === 'recycle_bin' && recycleBin.length > 0 && (
                <span className="ms-auto badge rounded-pill bg-danger" style={{ fontSize: '0.7rem' }}>
                  {recycleBin.length}
                </span>
              )}
            </button>
          ))}
          <button className="nav-item text-danger w-100 text-start" onClick={handleLogout} style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '12px 16px', border: 'none', background: 'none' }}>
            <i className="fas fa-sign-out-alt" style={{ width: 20 }} />
            Logout
          </button>

        </div>

        <div className="p-3 mt-auto" style={{ borderTop: '1px solid var(--z-border)' }}>
          <div style={{ fontSize: '0.75rem', color: 'var(--z-muted)' }}>Logged in as</div>
          <div style={{ color: 'var(--z-text)', fontWeight: 700, fontSize: '0.85rem', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {adminUser?.full_name}
          </div>
          <div style={{ color: 'var(--z-primary)', fontSize: '0.72rem', textTransform: 'capitalize', fontWeight: 600 }}>
            <i className="fas fa-user-shield me-1" />{adminUser?.role}
          </div>
        </div>
      </aside>

      {/* MAIN CONTAINER */}
      <main className="admin-content" style={{ padding: '24px 32px' }}>
        {/* Topbar */}
        <div className="admin-topbar" style={{ background: 'var(--z-bg-card)', borderRadius: '12px', border: '1px solid var(--z-border)', padding: '16px 24px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '24px' }}>
          <div>
            <h4 style={{ margin: 0, fontFamily: 'Outfit', fontWeight: 800, color: 'var(--z-text)' }}>
              {menuItems.find(item => item.id === activeMenu)?.label || 'Dashboard'}
            </h4>
          </div>
          <div className="d-flex align-items-center gap-3">
            <button onClick={toggleTheme} title="Toggle theme" style={{ border: 'none', background: 'none', cursor: 'pointer', fontSize: '1.25rem', color: 'var(--z-text)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <i className={theme === 'dark' ? 'fas fa-sun text-warning' : 'fas fa-moon text-secondary'} />
            </button>
          </div>

        </div>

        {/* 1. OVERVIEW MENU */}
        {activeMenu === 'overview' && (
          <div className="fade-in">
            {/* KPI ROW */}
            <div className="row g-4 mb-4">
              {[
                { label: 'TOTAL EVALUATIONS', val: displayStats.total, icon: 'fa-users', iconBg: theme === 'dark' ? 'rgba(2, 132, 199, 0.2)' : '#e0f2fe', iconColor: theme === 'dark' ? '#38bdf8' : '#0284c7' },
                { label: 'INTERESTED', val: displayStats.interested, icon: 'fa-thumbs-up', iconBg: theme === 'dark' ? 'rgba(16, 185, 129, 0.2)' : '#e6fcf5', iconColor: theme === 'dark' ? '#34d399' : '#0ca678' },
                { label: 'NOT INTERESTED', val: displayStats.notInterested, icon: 'fa-thumbs-down', iconBg: theme === 'dark' ? 'rgba(239, 68, 68, 0.2)' : '#fff5f5', iconColor: theme === 'dark' ? '#f87171' : '#fa5252' },
                { label: 'REGISTERED STUDENTS', val: displayStats.registeredStudents, icon: 'fa-address-card', iconBg: theme === 'dark' ? 'rgba(121, 80, 242, 0.2)' : '#f3f0ff', iconColor: theme === 'dark' ? '#a78bfa' : '#7950f2' }
              ].map((k, i) => (
                <div className="col-12 col-sm-6 col-xl-3" key={i}>
                  <div className="kpi-card" style={{
                    background: 'var(--z-bg-card)',
                    border: '1px solid var(--z-border)',
                    borderRadius: '16px',
                    padding: '24px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    boxShadow: '0 1px 3px 0 rgba(0, 0, 0, 0.05)',
                    position: 'relative'
                  }}>
                    <div>
                      <div className="kpi-val" style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--z-text)', lineHeight: '1' }}>{k.val}</div>
                      <div className="kpi-lbl" style={{ color: 'var(--z-muted)', fontSize: '0.75rem', fontWeight: 700, letterSpacing: '0.5px', marginTop: '6px' }}>{k.label}</div>
                    </div>
                    <div style={{
                      width: '48px',
                      height: '48px',
                      borderRadius: '12px',
                      backgroundColor: k.iconBg,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: k.iconColor,
                      fontSize: '1.25rem'
                    }}>
                      <i className={`fas ${k.icon}`} />
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* SECOND ROW: SUBMISSIONS & DONUT */}
            <div className="row g-4 mb-4">
              <div className="col-lg-8">
                <div className="glass-card p-4 h-100" style={{ background: 'var(--z-bg-card)', borderRadius: '16px', border: '1px solid var(--z-border)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px' }}>
                    <h6 style={{ color: 'var(--z-text)', fontWeight: 800, fontSize: '0.9rem', margin: 0 }}>
                      <i className="fas fa-chart-area me-2" style={{ color: '#0ea5e9' }} />Submissions Over Time
                    </h6>
                    {chartData.length > 0 && (
                      <span style={{ fontSize: '0.75rem', color: 'var(--z-muted)', background: 'var(--z-bg-card2)', padding: '3px 10px', borderRadius: '20px', fontWeight: 600 }}>
                        {chartData.reduce((s, d) => s + parseInt(d.total), 0)} total
                      </span>
                    )}
                  </div>
                  {(() => {
                    const hasData = chartData.length > 0;
                    const chartH = 140;
                    if (!hasData) {
                      return (
                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: `${chartH}px`, color: 'var(--z-muted)', fontSize: '0.85rem' }}>
                          <i className="fas fa-chart-line mb-2" style={{ fontSize: '1.8rem', opacity: 0.4 }} />
                          <span>No evaluations found. Import an Excel file to see daily trends.</span>
                        </div>
                      );
                    }
                    const vals = chartData.map(d => parseInt(d.total));
                    const maxVal = Math.max(...vals, 1);
                    const ySteps = 4;
                    const yMax = Math.ceil(maxVal / ySteps) * ySteps || 4;
                    const chartW = 500;
                    const gap = chartW / Math.max(chartData.length - 1, 1);
                    const pts = chartData.map((d, i) => ({
                      x: i * gap,
                      y: chartH - (parseInt(d.total) / yMax) * chartH * 0.82 - 8,
                      val: parseInt(d.total),
                      label: new Date(d.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
                    }));
                    const areaD = `M 0 ${chartH} ${pts.map(p => `L ${p.x} ${p.y}`).join(' ')} L ${pts[pts.length-1].x} ${chartH} Z`;
                    const lineD = pts.map((p,i) => `${i===0?'M':'L'} ${p.x} ${p.y}`).join(' ');
                    return (
                      <div style={{ display: 'flex', gap: '8px', alignItems: 'flex-start' }}>
                        {/* Y-axis */}
                        <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', height: `${chartH}px`, width: '28px', textAlign: 'right', flexShrink: 0 }}>
                          {Array.from({length: ySteps+1}, (_,i) => (
                            <span key={i} style={{ fontSize: '0.65rem', color: 'var(--z-muted)', fontWeight: 600, lineHeight: 1 }}>
                              {Math.round((yMax/ySteps)*(ySteps-i))}
                            </span>
                          ))}
                        </div>
                        {/* Chart area */}
                        <div style={{ flex: 1 }}>
                          <svg width="100%" height={chartH} viewBox={`0 0 ${chartW} ${chartH}`} preserveAspectRatio="none" style={{ display: 'block', overflow: 'visible' }}>
                            <defs>
                              <linearGradient id="sotGrad" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="0%" stopColor="#0ea5e9" stopOpacity="0.3" />
                                <stop offset="100%" stopColor="#0ea5e9" stopOpacity="0" />
                              </linearGradient>
                            </defs>
                            {Array.from({length:ySteps+1},(_,i) => (
                              <line key={i} x1="0" y1={(chartH/ySteps)*i} x2={chartW} y2={(chartH/ySteps)*i}
                                stroke="var(--z-border)" strokeWidth="1" strokeDasharray="4,4" />
                            ))}
                            <path d={areaD} fill="url(#sotGrad)" />
                            <path d={lineD} fill="none" stroke="#0ea5e9" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                            {pts.map((p,i) => (
                              <g key={i}>
                                <circle cx={p.x} cy={p.y} r="6" fill="#0ea5e9" fillOpacity="0.12" />
                                <circle cx={p.x} cy={p.y} r="3.5" fill="#0ea5e9" stroke="var(--z-bg-card)" strokeWidth="1.5" />
                              </g>
                            ))}
                          </svg>
                          {/* X-axis labels */}
                          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '6px' }}>
                            <span style={{ fontSize: '0.65rem', color: 'var(--z-muted)', fontWeight: 600 }}>{pts[0].label}</span>
                            {pts.length > 2 && <span style={{ fontSize: '0.65rem', color: 'var(--z-muted)', fontWeight: 600 }}>{pts[Math.floor(pts.length/2)].label}</span>}
                            <span style={{ fontSize: '0.65rem', color: 'var(--z-muted)', fontWeight: 600 }}>{pts[pts.length-1].label}</span>
                          </div>
                        </div>
                      </div>
                    );
                  })()}
                </div>
              </div>

              <div className="col-lg-4">
                <div className="glass-card p-4 h-100" style={{ background: 'var(--z-bg-card)', borderRadius: '16px', border: '1px solid var(--z-border)' }}>
                  <h6 style={{ color: 'var(--z-text)', fontWeight: 800, marginBottom: '20px', fontSize: '0.9rem' }}>
                    <i className="fas fa-heart me-2" style={{ color: '#ef4444' }} />Interest Breakdown
                  </h6>
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '160px' }}>
                    <div style={{
                      width: '130px', height: '130px', borderRadius: '50%',
                      background: interestConic, display: 'flex', alignItems: 'center',
                      justifyContent: 'center', boxShadow: '0 8px 24px rgba(0,0,0,0.12)'
                    }}>
                      <div style={{
                        width: '85px', height: '85px', borderRadius: '50%',
                        backgroundColor: 'var(--z-bg-card)', display: 'flex',
                        flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
                        fontSize: '0.9rem', fontWeight: 800, color: 'var(--z-text)'
                      }}>
                        <span>{displayStats.conversionRate}%</span>
                        <span style={{ fontSize: '0.6rem', color: 'var(--z-muted)', fontWeight: 600, textTransform: 'uppercase' }}>Yes</span>
                      </div>
                    </div>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '16px', fontSize: '0.75rem' }}>
                    {[
                      { label: 'Interested', val: displayStats.interested, color: '#0284c7' },
                      { label: 'Not Interested', val: displayStats.notInterested, color: '#ef4444' }
                    ].map((item, i) => (
                      <div key={i} className="d-flex justify-content-between align-items-center">
                        <span className="d-flex align-items-center gap-2" style={{ color: 'var(--z-muted)' }}>
                          <span style={{ width: '10px', height: '10px', borderRadius: '3px', backgroundColor: item.color, flexShrink: 0 }} />
                          {item.label}
                        </span>
                        <strong style={{ color: 'var(--z-text)' }}>{item.val}</strong>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* THIRD ROW: MONTHLY SUBMISSIONS + YEARLY TREND */}
            <div className="row g-4 mb-4">
              <div className="col-lg-7">
                <div className="glass-card p-4 h-100" style={{ background: 'var(--z-bg-card)', borderRadius: '16px', border: '1px solid var(--z-border)' }}>
                  <h6 style={{ color: 'var(--z-text)', fontWeight: 800, marginBottom: '20px', fontSize: '0.9rem' }}>
                    <i className="fas fa-calendar-alt me-2" style={{ color: '#3b82f6' }} />Monthly Submissions
                  </h6>
                  {(() => {
                    const hasData = monthlyData.length > 0;
                    if (!hasData) {
                      return (
                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '160px', color: 'var(--z-muted)', fontSize: '0.85rem' }}>
                          <i className="fas fa-calendar-alt mb-2" style={{ fontSize: '1.8rem', opacity: 0.4 }} />
                          <span>No monthly submissions found.</span>
                        </div>
                      );
                    }
                    const maxVal = Math.max(...monthlyData.map(d => parseInt(d.total)), 1);
                    return (
                      <div style={{ position: 'relative', height: '160px', display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', padding: '0 4px 24px 4px' }}>
                        {/* Gridlines */}
                        {[0,1,2,3].map(i => (
                          <div key={i} style={{ position: 'absolute', left: 0, right: 0, bottom: `calc(24px + ${(i/3)*100}%)`, borderTop: '1px dashed var(--z-border)', pointerEvents: 'none' }} />
                        ))}
                        {monthlyData.map((d, i) => {
                          const val = parseInt(d.total);
                          const pct = (val / maxVal) * 100;
                          return (
                            <div key={i} title={`${d.month}: ${val}`}
                              style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', height: '100%', justifyContent: 'flex-end', position: 'relative', zIndex: 1 }}>
                              {val > 0 && (
                                <span style={{ fontSize: '0.62rem', color: '#3b82f6', fontWeight: 800, marginBottom: '2px' }}>{val}</span>
                              )}
                              <div style={{
                                width: 'min(80%, 28px)', height: `${pct * 0.82}%`,
                                background: 'linear-gradient(to top, #3b82f6, #60a5fa)',
                                borderRadius: '3px 3px 0 0',
                                boxShadow: val > 0 ? '0 3px 10px rgba(59,130,246,0.25)' : 'none',
                                transition: 'height 0.4s ease'
                              }} />
                              <span style={{ position: 'absolute', bottom: '-20px', fontSize: '0.58rem', color: 'var(--z-muted)', fontWeight: 700 }}>{d.month?.substring(0,3)}</span>
                            </div>
                          );
                        })}
                      </div>
                    );
                  })()}
                </div>
              </div>

              <div className="col-lg-5">
                <div className="glass-card p-4 h-100" style={{ background: 'var(--z-bg-card)', borderRadius: '16px', border: '1px solid var(--z-border)' }}>
                  <h6 style={{ color: 'var(--z-text)', fontWeight: 800, marginBottom: '20px', fontSize: '0.9rem' }}>
                    <i className="fas fa-chart-bar me-2" style={{ color: '#10b981' }} />Yearly Trend
                  </h6>
                  {(() => {
                    const hasData = yearlyData.length > 0;
                    if (!hasData) {
                      return (
                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '160px', color: 'var(--z-muted)', fontSize: '0.85rem' }}>
                          <i className="fas fa-chart-bar mb-2" style={{ fontSize: '1.8rem', opacity: 0.4 }} />
                          <span>No yearly submissions found.</span>
                        </div>
                      );
                    }
                    const maxVal = Math.max(...yearlyData.map(d => parseInt(d.total)), 1);
                    return (
                      <div style={{ position: 'relative', height: '160px', display: 'flex', alignItems: 'flex-end', justifyContent: 'center', gap: '20px', padding: '0 12px 24px 12px' }}>
                        {[0,1,2,3].map(i => (
                          <div key={i} style={{ position: 'absolute', left: 0, right: 0, bottom: `calc(24px + ${(i/3)*100}%)`, borderTop: '1px dashed var(--z-border)', pointerEvents: 'none' }} />
                        ))}
                        {yearlyData.map((d, i) => {
                          const val = parseInt(d.total);
                          const pct = (val / maxVal) * 100;
                          const grad = ['linear-gradient(to top,#10b981,#34d399)','linear-gradient(to top,#3b82f6,#60a5fa)','linear-gradient(to top,#f59e0b,#fbbf24)','linear-gradient(to top,#8b5cf6,#a78bfa)'];
                          return (
                            <div key={i} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', height: '100%', justifyContent: 'flex-end', position: 'relative', zIndex: 1, width: '72px' }}>
                              <span style={{ fontSize: '0.72rem', color: 'var(--z-text)', fontWeight: 800, marginBottom: '4px' }}>{val}</span>
                              <div style={{
                                width: '100%', height: `${pct * 0.82}%`,
                                background: grad[i % grad.length],
                                borderRadius: '6px 6px 0 0',
                                boxShadow: val > 0 ? '0 4px 16px rgba(16,185,129,0.2)' : 'none',
                                transition: 'height 0.4s ease'
                              }} />
                              <span style={{ position: 'absolute', bottom: '-20px', fontSize: '0.72rem', color: 'var(--z-muted)', fontWeight: 700 }}>{d.year}</span>
                            </div>
                          );
                        })}
                      </div>
                    );
                  })()}
                </div>
              </div>
            </div>

            {/* FOURTH ROW: TOP DEPARTMENTS & SOURCES */}
            <div className="row g-4">
              <div className="col-lg-8">
                <div className="glass-card p-4 h-100" style={{ background: 'var(--z-bg-card)', borderRadius: '16px', border: '1px solid var(--z-border)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px' }}>
                    <h6 style={{ color: 'var(--z-text)', fontWeight: 800, fontSize: '0.9rem', margin: 0 }}>
                      <i className="fas fa-graduation-cap me-2" style={{ color: '#6366f1' }} />Top Departments
                    </h6>
                    <span style={{ fontSize: '0.72rem', color: 'var(--z-muted)', fontWeight: 600 }}>by submissions</span>
                  </div>
                  {(() => {
                    const deptEntries = Object.entries(displayStats.breakdowns.departments || {})
                      .filter(([name]) => name && name !== 'Unspecified' && !name.includes('[object'))
                      .sort(([,a],[,b]) => b - a)
                      .slice(0, 9);
                    const hasData = deptEntries.length > 0;
                    if (!hasData) {
                      return (
                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '220px', color: 'var(--z-muted)', fontSize: '0.85rem' }}>
                          <i className="fas fa-graduation-cap mb-2" style={{ fontSize: '1.8rem', opacity: 0.4 }} />
                          <span>No department statistics available.</span>
                        </div>
                      );
                    }
                    const maxVal = Math.max(...deptEntries.map(([,c]) => c), 1);
                    const gradients = [
                      'linear-gradient(90deg,#3b82f6,#60a5fa)',
                      'linear-gradient(90deg,#10b981,#34d399)',
                      'linear-gradient(90deg,#f59e0b,#fcd34d)',
                      'linear-gradient(90deg,#8b5cf6,#a78bfa)',
                      'linear-gradient(90deg,#ec4899,#f472b6)',
                      'linear-gradient(90deg,#0ea5e9,#38bdf8)',
                      'linear-gradient(90deg,#ef4444,#f87171)',
                      'linear-gradient(90deg,#14b8a6,#2dd4bf)',
                      'linear-gradient(90deg,#f97316,#fb923c)',
                    ];
                    return (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                        {deptEntries.map(([name, count], idx) => {
                          const pct = (count / maxVal) * 100;
                          return (
                            <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                              {/* Rank badge */}
                              <div style={{
                                width: '26px', height: '26px', borderRadius: '50%', flexShrink: 0,
                                background: idx < 3 ? gradients[idx] : 'var(--z-bg-card2)',
                                color: idx < 3 ? '#fff' : 'var(--z-muted)',
                                display: 'flex', alignItems: 'center', justifyContent: 'center',
                                fontSize: '0.7rem', fontWeight: 800
                              }}>
                                {idx + 1}
                              </div>
                              <div style={{ flex: 1, minWidth: 0 }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                                  <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--z-text)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '70%' }}>{name}</span>
                                  <span style={{ fontSize: '0.78rem', fontWeight: 800, color: '#3b82f6', flexShrink: 0, marginLeft: '8px' }}>
                                    {count}
                                  </span>
                                </div>
                                <div style={{ height: '7px', background: 'var(--z-bg-card2)', borderRadius: '4px', overflow: 'hidden' }}>
                                  <div style={{
                                    width: `${pct}%`, height: '100%',
                                    background: gradients[idx % gradients.length],
                                    borderRadius: '4px',
                                    transition: 'width 0.8s cubic-bezier(0.4,0,0.2,1)'
                                  }} />
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    );
                  })()}
                </div>
              </div>



              <div className="col-lg-4">
                <div className="glass-card p-4 h-100" style={{ background: 'var(--z-bg-card)', borderRadius: '16px', border: '1px solid var(--z-border)' }}>
                  <h6 style={{ color: 'var(--z-text)', fontWeight: 800, marginBottom: '24px', fontSize: '0.9rem' }}>How Students Heard About ZUST</h6>
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '180px' }}>
                    <div style={{
                      width: '130px',
                      height: '130px',
                      borderRadius: '50%',
                      background: conicBg,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      position: 'relative'
                    }}>
                      <div style={{
                        width: '85px',
                        height: '85px',
                        borderRadius: '50%',
                        backgroundColor: 'var(--z-bg-card)',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '0.85rem',
                        fontWeight: 700,
                        color: 'var(--z-text)'
                      }}>
                        <span>{displayStats.total}</span>
                        <span style={{ fontSize: '0.58rem', color: 'var(--z-muted)', fontWeight: 500, textTransform: 'uppercase' }}>Answers</span>
                      </div>
                    </div>
                  </div>
                  {/* Legend */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '16px', fontSize: '0.75rem' }}>
                    {sourcesData.map(([src, count], idx) => {
                      const pct = displayStats.total ? Math.round((count / displayStats.total) * 100) : 0;
                      return (
                        <div key={idx} className="d-flex justify-content-between align-items-center">
                          <span className="d-flex align-items-center gap-2" style={{ color: 'var(--z-muted)' }}>
                            <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: colors[idx % colors.length] }} />
                            {src}
                          </span>
                          <strong style={{ color: 'var(--z-text)' }}>{pct}%</strong>
                        </div>
                      );
                    })}
                    {sourcesData.length === 0 && (
                      <div className="text-center py-2" style={{ color: 'var(--z-muted)', fontSize: '0.78rem' }}>
                        No records found.
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 2. STUDENTS MENU */}
        {activeMenu === 'students' && (
          <div className="fade-in">
            {/* FILTER PANEL */}
            <div className="glass-card p-4 mb-4">
              <div className="row g-3">
                <div className="col-md-3">
                  <label className="z-label">Search Name/Phone</label>
                  <input
                    className="z-input"
                    placeholder="Enter keywords..."
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                  />
                </div>
                <div className="col-md-2">
                  <label className="z-label">School</label>
                  <select className="z-select" value={filterSchool} onChange={e => setFilterSchool(e.target.value)}>
                    <option value="">All Schools</option>
                    {schoolsData.schools.map(sch => (
                      <option key={sch.name} value={sch.name}>{sch.name} ({sch.total_students})</option>
                    ))}
                  </select>
                </div>
                <div className="col-md-2">
                  <label className="z-label">Faculty</label>
                  <select className="z-select" value={filterFaculty} onChange={e => { setFilterFaculty(e.target.value); setFilterDept(''); }}>
                    <option value="">All Faculties</option>
                    {faculties.map(f => <option key={f.id} value={f.id}>{f.name}</option>)}
                  </select>
                </div>
                <div className="col-md-2">
                  <label className="z-label">Department</label>
                  <select className="z-select" value={filterDept} onChange={e => setFilterDept(e.target.value)} disabled={!filterFaculty}>
                    <option value="">All Departments</option>
                    {departments.filter(d => d.faculty_id === filterFaculty).map(d => (
                      <option key={d.id} value={d.id}>{d.name}</option>
                    ))}
                  </select>
                </div>
                <div className="col-md-1.5">
                  <label className="z-label">Shift/Time</label>
                  <select className="z-select" value={filterShift} onChange={e => setFilterShift(e.target.value)}>
                    <option value="">All</option>
                    <option value="full_time">Full Time</option>
                    <option value="part_time">Part Time</option>
                  </select>
                </div>
                <div className="col-md-1.5">
                  <label className="z-label">Wants Study?</label>
                  <select className="z-select" value={filterInterest} onChange={e => setFilterInterest(e.target.value)}>
                    <option value="">All</option>
                    <option value="true">Yes</option>
                    <option value="false">No</option>
                  </select>
                </div>
              </div>
            </div>

            {/* ACTION PANEL */}
            <div className="d-flex justify-content-between align-items-center mb-3">
              <span style={{ fontSize: '0.85rem', color: 'var(--z-muted)' }}>
                Found <strong>{evaluationsTotal}</strong> student evaluations (showing {filteredEvals.length})
              </span>
              <div className="d-flex gap-2 flex-wrap">
                <button className="btn-z btn-sm" onClick={exportToCSV} style={{ border: 'none' }}>
                  <i className="fas fa-file-csv me-2" />Export CSV
                </button>
                <button className="btn-z-outline btn-sm" onClick={loadAllData} style={{ borderColor: 'var(--z-border)', color: 'var(--z-muted)' }}>
                  <i className="fas fa-sync" /> Refresh
                </button>
                <button
                  className="btn btn-sm btn-outline-danger"
                  onClick={handleDeleteAllEvaluations}
                  style={{ borderRadius: 8, fontWeight: 700, letterSpacing: '0.3px', display: 'flex', alignItems: 'center', gap: 6 }}
                >
                  <i className="fas fa-fire" /> Clear All Data
                </button>
              </div>
            </div>

            {/* TABLE */}
            <div className="z-table-wrap">
              <div className="table-responsive">
                <table className="z-table">
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Phone</th>
                      <th>School</th>
                      <th>Interested?</th>
                      <th>Faculty & Dept</th>
                      <th>Attribution</th>
                      <th>Status</th>
                      <th className="text-center">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredEvals.map(ev => (
                      <tr key={ev.id}>
                        <td style={{ fontWeight: 600 }}>{ev.student_name}</td>
                        <td>{ev.phone_number}</td>
                        <td>{ev.school_name || '—'} {ev.graduation_year ? `(${ev.graduation_year})` : ''}</td>
                        <td>
                          <span className={ev.wants_to_study ? 'badge-yes' : 'badge-no'}>
                            {ev.wants_to_study ? 'Yes' : 'No'}
                          </span>
                        </td>
                        <td>
                          <div style={{ fontWeight: 600 }}>{ev.faculties?.name || '—'}</div>
                          <div style={{ fontSize: '0.78rem', color: 'var(--z-muted)' }}>{ev.departments?.name || '—'}</div>
                        </td>
                        <td style={{ textTransform: 'capitalize' }}>
                          {(ev.heard_about_source || '—').replace('_', ' ')}
                        </td>
                        <td>
                          <select
                            value={ev.status}
                            className={`z-select py-1 px-2 ${statusColors[ev.status] || 'badge-pending'}`}
                            style={{ fontSize: '0.8rem', width: 'auto', border: 'none', borderRadius: 50, fontWeight: 600 }}
                            onChange={e => handleStatusChange(ev.id, e.target.value)}
                          >
                            <option value="pending" style={{ color: '#000' }}>Pending</option>
                            <option value="reviewed" style={{ color: '#000' }}>Reviewed</option>
                            <option value="contacted" style={{ color: '#000' }}>Contacted</option>
                            <option value="enrolled" style={{ color: '#000' }}>Enrolled</option>
                          </select>
                        </td>
                        <td className="text-center">
                          <button
                            className="btn btn-sm btn-outline-danger"
                            onClick={() => handleSoftDeleteEvaluation(ev.id)}
                            title="Soft delete evaluation"
                            style={{ padding: '4px 8px', borderRadius: 8 }}
                          >
                            <i className="fas fa-trash-alt" />
                          </button>
                        </td>
                      </tr>
                    ))}
                    {filteredEvals.length === 0 && (
                      <tr>
                        <td colSpan={8} className="text-center py-5" style={{ color: 'var(--z-muted)' }}>
                          No matching student evaluation records found.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* 3. STUDENTS LIST */}
        {activeMenu === 'students_list' && (
          <div className="fade-in">
            <div className="glass-card p-4 mb-4">
              <div className="row g-3 align-items-end">
                <div className="col-md-3">
                  <label className="filter-label">Faculty</label>
                  <select className="z-select" value={stuFilterFaculty} onChange={e => setStuFilterFaculty(e.target.value)}>
                    <option value="">All Faculties</option>
                    {faculties.filter(f => !f.is_deleted).map(f => <option key={f.id} value={f.id}>{f.name}</option>)}
                  </select>
                </div>
                <div className="col-md-2">
                  <label className="filter-label">Study Shift</label>
                  <select className="z-select" value={stuFilterShift} onChange={e => setStuFilterShift(e.target.value)}>
                    <option value="">All Shifts</option>
                    <option value="full_time">Full Time</option>
                    <option value="part_time">Part Time</option>
                  </select>
                </div>
                <div className="col-md-3">
                  <label className="filter-label">School</label>
                  <select className="z-select" value={stuFilterSchool} onChange={e => setStuFilterSchool(e.target.value)}>
                    <option value="">All Schools</option>
                    {[...new Set(studentsList.filter(s => s.school_name).map(s => s.school_name))].sort().map(s =>
                      <option key={s} value={s}>{s}</option>
                    )}
                  </select>
                </div>
                <div className="col-md-4">
                  <label className="filter-label">Search</label>
                  <input className="z-input" placeholder="Name or phone..." value={stuSearch} onChange={e => setStuSearch(e.target.value)} />
                </div>
              </div>
            </div>

            <div className="d-flex justify-content-between align-items-center mb-3">
              <span style={{ fontSize: '0.85rem', color: 'var(--z-muted)' }}>
                Found <strong>{studentsTotal}</strong> students (showing {filteredStudents.length})
              </span>
              <div>
                <button className="btn-z-outline btn-sm" onClick={loadAllData} style={{ borderColor: 'var(--z-border)', color: 'var(--z-muted)' }}>
                  <i className="fas fa-sync" /> Refresh
                </button>
              </div>
            </div>

            <div className="z-table-wrap">
              <div className="table-responsive">
                <table className="z-table">
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Phone</th>
                      <th>School</th>
                      <th>Grad Year</th>
                      <th>Faculty</th>
                      <th>Department</th>
                      <th>Shift</th>
                      <th>Interested?</th>
                      <th className="text-center">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredStudents.map(st => (
                      <tr key={st.id}>
                        <td style={{ fontWeight: 600 }}>{st.name}</td>
                        <td>{st.phone_number || '—'}</td>
                        <td>{st.school_name || '—'}</td>
                        <td>{st.graduation_year || '—'}</td>
                        <td>{st.faculty_name || '—'}</td>
                        <td>{st.department_name || '—'}</td>
                        <td style={{ textTransform: 'capitalize' }}>{st.study_shift ? st.study_shift.replace('_', ' ') : '—'}</td>
                        <td>
                          <span className={st.wants_to_study ? 'badge-yes' : 'badge-no'}>
                            {st.wants_to_study ? 'Yes' : 'No'}
                          </span>
                        </td>
                        <td className="text-center">
                          <div className="d-flex gap-1 justify-content-center">
                            <button className="btn btn-sm btn-outline-primary" onClick={() => handleEditStudent(st)} title="Edit" style={{ padding: '4px 8px', borderRadius: 8 }}>
                              <i className="fas fa-edit" />
                            </button>
                            <button className="btn btn-sm btn-outline-danger" onClick={() => handleDeleteStudent(st.id, st.name)} title="Delete" style={{ padding: '4px 8px', borderRadius: 8 }}>
                              <i className="fas fa-trash-alt" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                    {filteredStudents.length === 0 && (
                      <tr>
                        <td colSpan={9} className="text-center py-5" style={{ color: 'var(--z-muted)' }}>
                          No students found.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* 2b. SCHOOLS MENU */}
        {activeMenu === 'schools' && (
          <div className="fade-in">
            {/* TOP 3 SCHOOLS */}
            <h5 className="mb-3" style={{ color: 'var(--z-text)', fontWeight: 800, fontFamily: 'Outfit' }}>🏆 Top 3 Schools</h5>
            <div className="row g-4 mb-5">
              {schoolsData.topThree && schoolsData.topThree.map((sch, idx) => {
                const medalColors = ['#ffd700', '#c0c0c0', '#cd7f32'];
                const medals = ['🥇 Gold Medal', '🥈 Silver Medal', '🥉 Bronze Medal'];
                return (
                  <div className="col-md-4" key={sch.name}>
                    <div className="glass-card p-4 text-center" style={{ borderTop: `4px solid ${medalColors[idx]}` }}>
                      <span style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--z-muted)', textTransform: 'uppercase' }}>{medals[idx]}</span>
                      <h3 style={{ margin: '12px 0', color: medalColors[idx], fontWeight: 800, fontFamily: 'Outfit' }}>{sch.name}</h3>
                      <div style={{ color: 'var(--z-text)', fontWeight: 700, fontSize: '1.1rem' }}>
                        {sch.total_students} Students
                      </div>
                    </div>
                  </div>
                );
              })}
              {(!schoolsData.topThree || schoolsData.topThree.length === 0) && (
                <div className="col-12 text-center py-4" style={{ color: 'var(--z-muted)' }}>No school rankings available yet.</div>
              )}
            </div>

            {/* ALL SCHOOLS LIST */}
            <h5 className="mb-3" style={{ color: 'var(--z-text)', fontWeight: 800, fontFamily: 'Outfit' }}>🏫 Feeding Schools Overview</h5>
            <div className="z-table-wrap">
              <table className="z-table">
                <thead>
                  <tr>
                    <th>School Name</th>
                    <th>Total Students Evaluated</th>
                  </tr>
                </thead>
                <tbody>
                  {schoolsData.schools && schoolsData.schools.map((sch, idx) => (
                    <tr key={sch.name}>
                      <td style={{ fontWeight: 600, fontSize: '1rem' }}>
                        <i className="fas fa-school me-2 text-primary" /> {sch.name}
                      </td>
                      <td>
                        <span className="badge bg-primary px-3 py-2" style={{ fontSize: '0.85rem', borderRadius: 20 }}>
                          {sch.total_students} Students
                        </span>
                      </td>
                    </tr>
                  ))}
                  {(!schoolsData.schools || schoolsData.schools.length === 0) && (
                    <tr>
                      <td colSpan={2} className="text-center py-5" style={{ color: 'var(--z-muted)' }}>No schools registered.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 3. FACULTIES CRUD MENU */}
        {activeMenu === 'faculties' && (
          <div className="fade-in">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <span style={{ fontSize: '0.88rem', color: 'var(--z-muted)' }}>
                Total <strong>{faculties.length}</strong> active faculties
              </span>
              <button className="btn-z btn-sm" onClick={() => openCRUDModal('faculty', 'add')} style={{ border: 'none' }}>
                <i className="fas fa-plus me-2" />Add Faculty
              </button>
            </div>

            <div className="z-table-wrap">
              <table className="z-table">
                <thead>
                  <tr>
                    <th>Faculty Name</th>
                    <th>Created At</th>
                    <th className="text-center">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {faculties.map(f => (
                    <tr key={f.id}>
                      <td style={{ fontWeight: 600, fontSize: '0.98rem' }}>{f.name}</td>
                      <td style={{ color: 'var(--z-muted)' }}>{new Date(f.created_at).toLocaleString()}</td>
                      <td className="text-center">
                        <div className="d-flex gap-2 justify-content-center">
                          <button className="btn btn-sm btn-outline-primary" onClick={() => openCRUDModal('faculty', 'edit', f)}>
                            <i className="fas fa-edit" />
                          </button>
                          <button className="btn btn-sm btn-outline-danger" onClick={() => handleSoftDeleteFaculty(f.id)}>
                            <i className="fas fa-trash-alt" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {faculties.length === 0 && (
                    <tr>
                      <td colSpan={3} className="text-center py-5" style={{ color: 'var(--z-muted)' }}>
                        No faculties configured. Click Add Faculty above.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 4. DEPARTMENTS CRUD MENU */}
        {activeMenu === 'departments' && (
          <div className="fade-in">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <span style={{ fontSize: '0.88rem', color: 'var(--z-muted)' }}>
                Total <strong>{departments.length}</strong> active departments
              </span>
              <button className="btn-z btn-sm" onClick={() => openCRUDModal('department', 'add')} style={{ border: 'none' }}>
                <i className="fas fa-plus me-2" />Add Department
              </button>
            </div>

            <div className="z-table-wrap">
              <table className="z-table">
                <thead>
                  <tr>
                    <th>Department Name</th>
                    <th>Associated Faculty</th>
                    <th>Created At</th>
                    <th className="text-center">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {departments.map(d => (
                    <tr key={d.id}>
                      <td style={{ fontWeight: 600, fontSize: '0.98rem' }}>{d.name}</td>
                      <td style={{ fontWeight: 500, color: 'var(--z-primary)' }}>{d.faculties?.name || '—'}</td>
                      <td style={{ color: 'var(--z-muted)' }}>{new Date(d.created_at).toLocaleString()}</td>
                      <td className="text-center">
                        <div className="d-flex gap-2 justify-content-center">
                          <button className="btn btn-sm btn-outline-primary" onClick={() => openCRUDModal('department', 'edit', d)}>
                            <i className="fas fa-edit" />
                          </button>
                          <button className="btn btn-sm btn-outline-danger" onClick={() => handleSoftDeleteDept(d.id)}>
                            <i className="fas fa-trash-alt" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {departments.length === 0 && (
                    <tr>
                      <td colSpan={4} className="text-center py-5" style={{ color: 'var(--z-muted)' }}>
                        No departments configured. Click Add Department above.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 5. USER MANAGEMENT MENU */}
        {activeMenu === 'users' && (
          <div className="fade-in">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <span style={{ fontSize: '0.88rem', color: 'var(--z-muted)' }}>
                Total <strong>{users.filter(u => !u.is_deleted).length}</strong> active users
              </span>
              <button className="btn-z btn-sm" onClick={() => setShowAddUserModal(true)} style={{ border: 'none' }}>
                <i className="fas fa-plus me-2" />Add User
              </button>
            </div>
            <div className="z-table-wrap">
              <table className="z-table">
                <thead>
                  <tr>
                    <th>Full Name</th>
                    <th>Email Address</th>
                    <th>System Role</th>
                    <th>Status</th>
                    <th className="text-center">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map(u => (
                    <tr key={u.id}>
                      <td style={{ fontWeight: 600 }}>{u.full_name}</td>
                      <td>{u.email}</td>
                      <td>
                        <select
                          className={`z-select py-1 px-2 ${u.role === 'admin' ? 'badge-admin' : u.role === 'staff' ? 'badge-staff' : 'badge-student'}`}
                          style={{ fontSize: '0.8rem', width: 'auto', border: 'none', borderRadius: 50, fontWeight: 600 }}
                          value={u.role}
                          onChange={e => handleRoleChange(u.id, e.target.value)}
                          disabled={u.id === adminUser?.id}
                        >
                          <option value="student" style={{ color: '#000' }}>Student</option>
                          <option value="staff" style={{ color: '#000' }}>Staff</option>
                          <option value="admin" style={{ color: '#000' }}>Admin</option>
                        </select>
                      </td>
                      <td>
                        <span className={u.is_deleted ? 'badge-no' : 'badge-yes'}>
                          {u.is_deleted ? 'Deactivated' : 'Active'}
                        </span>
                      </td>
                      <td className="text-center">
                          <div className="d-flex gap-1 justify-content-center">
                            <button className="btn btn-sm btn-outline-primary" onClick={() => handleOpenEditUser(u)} title="Edit" style={{ padding: '4px 8px', borderRadius: 8 }} disabled={u.id === adminUser?.id}>
                              <i className="fas fa-edit" />
                            </button>
                            <button className="btn btn-sm btn-outline-danger" onClick={() => handleDeleteUser(u.id, u.full_name)} title="Delete" style={{ padding: '4px 8px', borderRadius: 8 }} disabled={u.is_deleted || u.id === adminUser?.id}>
                              <i className="fas fa-trash-alt" />
                            </button>
                          </div>
                        </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 6. RECYCLE BIN MENU */}
        {activeMenu === 'recycle_bin' && (
          <div className="fade-in">
            {/* Recycle Bin Header with Purge All */}
            <div className="d-flex justify-content-between align-items-center mb-4">
              <div>
                <div className="alert alert-warning mb-0" style={{ background: 'rgba(245,158,11,0.12)', border: '1px solid rgba(245,158,11,0.3)', borderRadius: 14, color: 'var(--z-warning)', padding: '12px 20px' }}>
                  <i className="fas fa-info-circle me-2" />
                  <strong>Unified Recycle Bin:</strong> Soft-deleted items. Restore or permanently purge them.
                </div>
              </div>
              {recycleBin.length > 0 && (
                <button
                  className="btn btn-danger ms-3 d-flex align-items-center gap-2"
                  style={{ fontWeight: 700, borderRadius: 10, whiteSpace: 'nowrap', flexShrink: 0 }}
                  onClick={handlePurgeAllRecycleBin}
                >
                  <i className="fas fa-fire" /> Purge All ({recycleBin.length})
                </button>
              )}
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {recycleBin.map(item => (
                <div className="recycle-item" key={item.id}>
                  <div>
                    <div style={{ fontWeight: 700, color: 'var(--z-text)' }}>{item.name}</div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--z-muted)', marginTop: 2 }}>
                      Type: <span className="text-capitalize" style={{ color: 'var(--z-primary)' }}>{item.type}</span> · Deleted on: {new Date(item.deleted_at).toLocaleString()}
                    </div>
                  </div>
                  <div className="d-flex gap-2">
                    <button className="btn btn-sm btn-outline-success" onClick={() => handleRestore(item.id, item.type)}>
                      <i className="fas fa-trash-arrow-up me-1" /> Restore
                    </button>
                    <button className="btn btn-sm btn-outline-danger" onClick={() => handlePurge(item.id, item.type)}>
                      <i className="fas fa-fire me-1" /> Purge
                    </button>
                  </div>
                </div>
              ))}
              {recycleBin.length === 0 && (
                <div className="text-center py-5 glass-card" style={{ color: 'var(--z-muted)' }}>
                  <i className="fas fa-trash-can fa-3x mb-3 d-block" style={{ opacity: 0.3 }} />
                  <div style={{ marginBottom: 16 }}>Recycle Bin is empty. No deleted items found.</div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* 7. AUDIT TRAIL / LOGS */}
        {activeMenu === 'activity_log' && (
          <div className="fade-in">
            <div className="z-table-wrap p-3">
              {activityLogs.map(log => {
                let actionColor = 'var(--z-primary)';
                if (log.action === 'DELETE' || log.action === 'PURGE') actionColor = 'var(--z-danger)';
                if (log.action === 'RESTORE') actionColor = 'var(--z-success)';
                if (log.action === 'ROLE_CHANGE') actionColor = 'var(--z-warning)';

                return (
                  <div className="log-item" key={log.id}>
                    <div className="log-dot" style={{ background: 'var(--z-bg-card2)', color: actionColor }}>
                      <i className={
                        log.action === 'CREATE' ? 'fas fa-plus' :
                        log.action === 'DELETE' ? 'fas fa-trash-can' :
                        log.action === 'RESTORE' ? 'fas fa-trash-arrow-up' :
                        log.action === 'ROLE_CHANGE' ? 'fas fa-user-shield' : 'fas fa-pen'
                      } />
                    </div>
                    <div className="flex-1">
                      <div className="d-flex justify-content-between">
                        <strong style={{ color: 'var(--z-text)' }}>
                          {log.users?.full_name || 'Guest/Anonymous'}
                        </strong>
                        <span style={{ fontSize: '0.78rem', color: 'var(--z-muted)' }}>
                          {new Date(log.timestamp).toLocaleString()}
                        </span>
                      </div>
                      <div style={{ color: 'var(--z-muted)', fontSize: '0.85rem', marginTop: 2 }}>
                        Executed <span style={{ color: actionColor, fontWeight: 700 }}>{log.action}</span> on {log.entity_type} {log.details ? `— ${log.details}` : ''}
                      </div>
                    </div>
                  </div>
                );
              })}
              {activityLogs.length === 0 && (
                <div className="text-center py-5" style={{ color: 'var(--z-muted)' }}>
                  No administrative actions logged in audit trail yet.
                </div>
              )}
            </div>
          </div>
        )}
      </main>

      {/* CRUD MODAL FOR FACULTY/DEPARTMENT */}
      {showModal && (
        <div className="z-modal-overlay">
          <div className="z-modal">
            <div className="z-modal-header">
              <h5 style={{ fontFamily: 'Outfit', fontWeight: 800, color: 'var(--z-text)', margin: 0 }}>
                {modalMode === 'add' ? 'Add' : 'Edit'} {modalType === 'faculty' ? 'Faculty' : 'Department'}
              </h5>
              <button
                className="btn-close"
                style={{ filter: theme === 'dark' ? 'invert(1)' : 'none' }}
                onClick={() => setShowModal(false)}
              />
            </div>
            <form onSubmit={handleSaveModal}>
              <div className="z-modal-body">
                <div className="mb-3">
                  <label className="z-label">{modalType === 'faculty' ? 'Faculty Name' : 'Department Name'} *</label>
                  <input
                    className="z-input"
                    value={modalData.name}
                    onChange={e => setModalData({ ...modalData, name: e.target.value })}
                    placeholder="Enter name..."
                    required
                  />
                </div>
                {modalType === 'department' && (
                  <div className="mb-3">
                    <label className="z-label">Associated Faculty *</label>
                    <select
                      className="z-select"
                      value={modalData.faculty_id}
                      onChange={e => setModalData({ ...modalData, faculty_id: e.target.value })}
                      required
                    >
                      {faculties.map(f => (
                        <option key={f.id} value={f.id}>{f.name}</option>
                      ))}
                    </select>
                  </div>
                )}
                <div className="d-flex justify-content-end gap-2 mt-4">
                  <button type="button" className="btn-z-outline btn-sm text-dark" onClick={() => setShowModal(false)}>
                    Cancel
                  </button>
                  <button type="submit" className="btn-z btn-sm" style={{ border: 'none' }}>
                    Save Changes
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EXCEL IMPORT MODAL */}
      {showImportModal && (
        <div className="z-modal-overlay">
          <div className="z-modal">
            <div className="z-modal-header">
              <h5 style={{ fontFamily: 'Outfit', fontWeight: 800, color: 'var(--z-text)', margin: 0 }}>
                <i className="fas fa-file-excel me-2 text-success" /> Bulk Import Excel evaluations
              </h5>
              <button
                className="btn-close"
                style={{ filter: theme === 'dark' ? 'invert(1)' : 'none' }}
                onClick={() => setShowImportModal(false)}
              />
            </div>
            <form onSubmit={handleImportExcel}>
              <div className="z-modal-body">
                <div className="mb-3">
                  <label className="z-label">Select Excel File (.xlsx, .xls) *</label>
                  <input
                    type="file"
                    className="z-input"
                    accept=".xlsx, .xls"
                    onChange={e => {
                      setImportFile(e.target.files[0]);
                      setImportResult(null);
                    }}
                    required
                  />
                </div>

                {importing && (
                  <div className="text-center my-3" style={{ color: 'var(--z-primary)' }}>
                    <div className="spinner-border spinner-border-sm me-2" role="status" />
                    Uploading and parsing multi-sheet Excel file. Please wait...
                  </div>
                )}

                {importResult && (
                  <div className={`alert ${importResult.success ? 'alert-success' : 'alert-danger'} mt-3`} style={{ borderRadius: 12 }}>
                    <div><strong>{importResult.message}</strong></div>
                    {importResult.success && importResult.details && (() => {
                      const r = importResult.details.report || importResult.details;
                      return (
                        <div className="small mt-1">
                          <strong>{r.total_sheets || '?'}</strong> sheets processed | 
                          Imported: <strong>{r.total_imported || r.imported}</strong> | 
                          Skipped: <strong>{r.total_skipped || r.skipped}</strong> | 
                          Failed: <strong>{r.total_failed || r.failed}</strong>
                          {r.sheets && r.sheets.length > 0 && (
                            <ul className="mt-2 mb-0" style={{ fontSize: '0.78rem' }}>
                              {r.sheets.map((s, i) => (
                                <li key={i}>{s.name}: {s.imported} imported, {s.skipped} skipped, {s.failed} failed</li>
                              ))}
                            </ul>
                          )}
                          {r.errors && r.errors.length > 0 && (
                            <div className="mt-2">
                              <strong>Errors:</strong>
                              <ul style={{ fontSize: '0.75rem', maxHeight: '120px', overflow: 'auto' }}>
                                {r.errors.slice(0, 10).map((e, i) => <li key={i}>{e}</li>)}
                              </ul>
                            </div>
                          )}
                        </div>
                      );
                    })()}
                  </div>
                )}

                <div className="d-flex justify-content-end gap-2 mt-4">
                  <button type="button" className="btn-z-outline btn-sm text-dark" onClick={() => setShowImportModal(false)}>
                    Close
                  </button>
                  <button type="submit" className="btn-z btn-sm bg-success text-white" style={{ border: 'none' }} disabled={importing}>
                    {importing ? 'Processing...' : 'Upload & Import'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* STUDENT EDIT MODAL */}
      {showStudentModal && (
        <div className="z-modal-overlay">
          <div className="z-modal">
            <div className="z-modal-header">
              <h5 style={{ fontFamily: 'Outfit', fontWeight: 800, color: 'var(--z-text)', margin: 0 }}>
                <i className="fas fa-user-edit me-2 text-primary" /> Edit Student
              </h5>
              <button className="btn-close" style={{ filter: theme === 'dark' ? 'invert(1)' : 'none' }} onClick={() => setShowStudentModal(false)} />
            </div>
            <form onSubmit={handleSaveStudent}>
              <div className="z-modal-body">
                <div className="mb-3">
                  <label className="z-label">Name</label>
                  <input className="z-input" value={editStudent.name} onChange={e => setEditStudent({...editStudent, name: e.target.value})} required />
                </div>
                <div className="mb-3">
                  <label className="z-label">Phone Number</label>
                  <input className="z-input" value={editStudent.phone_number} onChange={e => setEditStudent({...editStudent, phone_number: e.target.value})} />
                </div>
                <div className="row g-3">
                  <div className="col-md-6">
                    <label className="z-label">Graduation Year</label>
                    <input className="z-input" type="number" min="2000" max="2099" value={editStudent.graduation_year} onChange={e => setEditStudent({...editStudent, graduation_year: e.target.value})} />
                  </div>
                  <div className="col-md-6">
                    <label className="z-label">School</label>
                    <select className="z-select" value={editStudent.school_id} onChange={e => setEditStudent({...editStudent, school_id: e.target.value})}>
                      <option value="">Select School</option>
                      {schoolsOptions.map(s => (
                        <option key={s.id} value={s.id}>{s.name}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="d-flex justify-content-end gap-2 mt-4">
                  <button type="button" className="btn-z-outline btn-sm text-dark" onClick={() => setShowStudentModal(false)}>Cancel</button>
                  <button type="submit" className="btn-z btn-sm" style={{ border: 'none' }}>Save Changes</button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ADD USER MODAL */}
      {showAddUserModal && (
        <div className="z-modal-overlay">
          <div className="z-modal">
            <div className="z-modal-header">
              <h5 style={{ fontFamily: 'Outfit', fontWeight: 800, color: 'var(--z-text)', margin: 0 }}>
                <i className="fas fa-user-plus me-2 text-primary" /> Add New User
              </h5>
              <button className="btn-close" style={{ filter: theme === 'dark' ? 'invert(1)' : 'none' }} onClick={() => setShowAddUserModal(false)} />
            </div>
            <form onSubmit={handleAddUser}>
              <div className="z-modal-body">
                <div className="mb-3">
                  <label className="z-label">Full Name *</label>
                  <input className="z-input" value={newUser.full_name} onChange={e => setNewUser({...newUser, full_name: e.target.value})} placeholder="Full name" required />
                </div>
                <div className="mb-3">
                  <label className="z-label">Email *</label>
                  <input className="z-input" type="email" value={newUser.email} onChange={e => setNewUser({...newUser, email: e.target.value})} placeholder="email@example.com" required />
                </div>
                <div className="mb-3">
                  <label className="z-label">Password *</label>
                  <input className="z-input" type="password" value={newUser.password} onChange={e => setNewUser({...newUser, password: e.target.value})} placeholder="Min 6 characters" required minLength={6} />
                </div>
                <div className="mb-3">
                  <label className="z-label">Role *</label>
                  <select className="z-select" value={newUser.role} onChange={e => setNewUser({...newUser, role: e.target.value})}>
                    <option value="admin">Admin</option>
                    <option value="staff">Staff</option>
                    <option value="student">Student</option>
                  </select>
                </div>
                <div className="d-flex justify-content-end gap-2 mt-4">
                  <button type="button" className="btn-z-outline btn-sm text-dark" onClick={() => setShowAddUserModal(false)}>Cancel</button>
                  <button type="submit" className="btn-z btn-sm" style={{ border: 'none' }} disabled={addingUser}>
                    {addingUser ? 'Creating...' : 'Create User'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDIT USER MODAL */}
      {showEditUserModal && (
        <div className="z-modal-overlay">
          <div className="z-modal">
            <div className="z-modal-header">
              <h5 style={{ fontFamily: 'Outfit', fontWeight: 800, color: 'var(--z-text)', margin: 0 }}>
                <i className="fas fa-user-edit me-2 text-primary" /> Edit User
              </h5>
              <button className="btn-close" style={{ filter: theme === 'dark' ? 'invert(1)' : 'none' }} onClick={() => setShowEditUserModal(false)} />
            </div>
            <form onSubmit={handleUpdateUser}>
              <div className="z-modal-body">
                <div className="mb-3">
                  <label className="z-label">Full Name *</label>
                  <input className="z-input" value={editUser.full_name} onChange={e => setEditUser({...editUser, full_name: e.target.value})} required />
                </div>
                <div className="mb-3">
                  <label className="z-label">Email *</label>
                  <input className="z-input" type="email" value={editUser.email} onChange={e => setEditUser({...editUser, email: e.target.value})} required />
                </div>
                <div className="mb-3">
                  <label className="z-label">Role *</label>
                  <select className="z-select" value={editUser.role} onChange={e => setEditUser({...editUser, role: e.target.value})}>
                    <option value="admin">Admin</option>
                    <option value="staff">Staff</option>
                    <option value="student">Student</option>
                  </select>
                </div>
                <div className="d-flex justify-content-end gap-2 mt-4">
                  <button type="button" className="btn-z-outline btn-sm text-dark" onClick={() => setShowEditUserModal(false)}>Cancel</button>
                  <button type="submit" className="btn-z btn-sm" style={{ border: 'none' }}>Save Changes</button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}