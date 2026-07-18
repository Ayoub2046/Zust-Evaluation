const express = require('express');
const router = express.Router();
const supabase = require('../config/supabase');
const { requireAuth, requireRole } = require('../middleware/auth');
const { logActivity } = require('../utils/logger');

function normalizeSource(raw) {
  if (!raw) return 'Other';
  const s = String(raw).toLowerCase().trim().replace(/[\s_\-]/g, '');
  if (s.includes('school') || s.includes('visit') || s.includes('program') || s.includes('dugsi') || s.includes('dugsiga')) return 'School Visit Program';
  if (s.includes('facebook') || s.includes('fb') || s.includes('whatsapp') || s.includes('what') || s.includes('instagram') || s.includes('insta') || s.includes('tiktok') || s.includes('tik') || s.includes('social') || s.includes('media') || s.includes('online') || s.includes('internet') || s.includes('website') || s.includes('web') || s.includes('telegram') || s.includes('snapchat')) return 'Social Media';
  if (s.includes('friend') || s.includes('relative') || s.includes('asxaab') || s.includes('saaxiib') || s.includes('family') || s.includes('ehel') || s.includes('qoys') || s.includes('parent') || s.includes('brother') || s.includes('sister') || s.includes('referred') || s.includes('people') || s.includes('wadaag') || s.includes('xiriir')) return 'Friends/Relatives';
  if (s.includes('ad') || s.includes('advert') || s.includes('poster') || s.includes('billboard') || s.includes('tv') || s.includes('television') || s.includes('radio') || s.includes('flyer') || s.includes('brochure') || s.includes('faafin') || s.includes('dariqa') || s.includes('bandhig')) return 'Advertisement';
  return 'Other';
}

router.use(requireAuth);
router.use(requireRole(['admin', 'staff']));

// 1. Dashboard Overview Stats
router.get('/stats', async (req, res) => {
  try {
    const { rows: evals } = await supabase.pool.query(
      `SELECT e.id, e.wants_to_study, e.study_shift, src.name as heard_about_source, e.status, e.created_at,
              e.faculty_id, e.department_id
       FROM evaluations e
       LEFT JOIN information_sources src ON e.source_id = src.id
       WHERE e.is_deleted = false`
    );

    const { rows: distinctRows } = await supabase.pool.query(
      `SELECT COUNT(*) as count FROM students WHERE is_deleted = false`
    );
    const registeredStudents = parseInt(distinctRows[0].count) || evals.length;

    const total = evals.length;
    let interested = 0, notInterested = 0;
    const shifts = { full_time: 0, part_time: 0 };
    const sources = { 'School Visit Program': 0, 'Social Media': 0, 'Friends/Relatives': 0, 'Advertisement': 0, 'Other': 0 };
    const statuses = { pending: 0, reviewed: 0, contacted: 0, enrolled: 0 };
    const faculties = {};
    const departments = {};

    for (const ev of evals) {
      if (ev.wants_to_study) interested++; else notInterested++;
      const shift = ev.study_shift;
      if (shift === 'full_time' || shift === 'Full Time') shifts.full_time++;
      else shifts.part_time++;
      const src = normalizeSource(ev.heard_about_source);
      sources[src] = (sources[src] || 0) + 1;
      const stat = ev.status || 'pending';
      statuses[stat] = (statuses[stat] || 0) + 1;
    }

    // Top faculties: get faculty names from DB (including unspecified)
    const { rows: facRows } = await supabase.pool.query(
      `SELECT COALESCE(f.name, 'Unspecified') as name, COUNT(*) as total FROM evaluations e
       LEFT JOIN faculties f ON f.id = e.faculty_id
       WHERE e.is_deleted = false
       GROUP BY f.name ORDER BY total DESC`
    );
    for (const r of facRows) {
      faculties[r.name] = parseInt(r.total);
    }

    // Top departments from DB (including unspecified)
    const { rows: deptRows } = await supabase.pool.query(
      `SELECT COALESCE(d.name, 'Unspecified') as name, COUNT(*) as total FROM evaluations e
       LEFT JOIN departments d ON d.id = e.department_id
       WHERE e.is_deleted = false
       GROUP BY d.name ORDER BY total DESC`
    );
    for (const r of deptRows) {
      departments[r.name] = parseInt(r.total);
    }

    res.status(200).json({
      total,
      registeredStudents: Math.max(registeredStudents, total),
      interested,
      notInterested,
      conversionRate: total ? Math.round((interested / total) * 100) : 0,
      breakdowns: { shifts, sources, statuses, faculties, departments }
    });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Chart data: submissions grouped by date
router.get('/chart-data', async (req, res) => {
  try {
    const { rows } = await supabase.pool.query(
      `SELECT DATE(created_at) as date, COUNT(*) as total
       FROM evaluations WHERE is_deleted = false
       GROUP BY DATE(created_at) ORDER BY date ASC`
    );
    res.status(200).json(rows);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Monthly submissions chart
router.get('/chart-monthly', async (req, res) => {
  try {
    const { rows } = await supabase.pool.query(
      `SELECT TO_CHAR(DATE_TRUNC('month', created_at), 'Mon YYYY') as month,
              DATE_TRUNC('month', created_at) as month_date,
              COUNT(*) as total
       FROM evaluations WHERE is_deleted = false
       GROUP BY DATE_TRUNC('month', created_at)
       ORDER BY month_date ASC`
    );
    res.status(200).json(rows);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Yearly submissions chart
router.get('/chart-yearly', async (req, res) => {
  try {
    const { rows } = await supabase.pool.query(
      `SELECT EXTRACT(YEAR FROM created_at)::int as year, COUNT(*) as total
       FROM evaluations WHERE is_deleted = false
       GROUP BY EXTRACT(YEAR FROM created_at)
       ORDER BY year ASC`
    );
    res.status(200).json(rows);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});


// 2. Evaluations with filters and pagination
router.get('/evaluations', async (req, res) => {
  try {
    const { faculty_id, department_id, status, study_shift, wants_to_study, search, school_name, page = 1, limit = 50 } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);
    const conditions = ['e.is_deleted = false'];
    const params = [];
    let paramIdx = 1;

    if (faculty_id) { conditions.push(`e.faculty_id = $${paramIdx++}`); params.push(faculty_id); }
    if (department_id) { conditions.push(`e.department_id = $${paramIdx++}`); params.push(department_id); }
    if (status) { conditions.push(`e.status = $${paramIdx++}`); params.push(status); }
    if (study_shift) { conditions.push(`e.study_shift = $${paramIdx++}`); params.push(study_shift); }
    if (wants_to_study !== undefined && wants_to_study !== '') {
      conditions.push(`e.wants_to_study = $${paramIdx++}`);
      params.push(wants_to_study === 'true');
    }
    if (school_name && school_name.trim() !== '') {
      conditions.push(`LOWER(sch.name) = LOWER($${paramIdx++})`);
      params.push(school_name.trim());
    }
    if (search && search.trim() !== '') {
      const term = `%${search.trim()}%`;
      conditions.push(`(LOWER(st.name) LIKE LOWER($${paramIdx}) OR st.phone_number LIKE $${paramIdx} OR LOWER(sch.name) LIKE LOWER($${paramIdx}))`);
      params.push(term);
      paramIdx++;
    }

    const whereClause = conditions.join(' AND ');

    const { rows: countRows } = await supabase.pool.query(
      `SELECT COUNT(*) as total 
       FROM evaluations e 
       LEFT JOIN students st ON e.student_id = st.id
       LEFT JOIN schools sch ON st.school_id = sch.id
       WHERE ${whereClause}`, params
    );
    const totalCount = parseInt(countRows[0].total);

    params.push(parseInt(limit));
    params.push(offset);
    const limitPlaceholder = paramIdx++;
    const offsetPlaceholder = paramIdx;

    const { rows } = await supabase.pool.query(
      `SELECT e.*,
              st.name AS student_name,
              st.phone_number AS phone_number,
              sch.name AS school_name,
              st.graduation_year AS graduation_year,
              src.name AS heard_about_source,
              json_build_object('id', f.id, 'name', f.name) as faculties,
              json_build_object('id', d.id, 'name', d.name) as departments
       FROM evaluations e
       LEFT JOIN students st ON e.student_id = st.id
       LEFT JOIN schools sch ON st.school_id = sch.id
       LEFT JOIN information_sources src ON e.source_id = src.id
       LEFT JOIN faculties f ON f.id = e.faculty_id
       LEFT JOIN departments d ON d.id = e.department_id
       WHERE ${whereClause}
       ORDER BY e.created_at DESC
       LIMIT $${limitPlaceholder} OFFSET $${offsetPlaceholder}`, params
    );

    res.status(200).json({ data: rows, total: totalCount, page: parseInt(page), limit: parseInt(limit) });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// 3. Update evaluation status
router.put('/evaluations/:id/status', async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    if (!['pending', 'reviewed', 'contacted', 'enrolled'].includes(status)) {
      return res.status(400).json({ error: 'Invalid status value.' });
    }
    const { rows } = await supabase.pool.query(
      `UPDATE evaluations SET status = $1, updated_at = NOW() WHERE id = $2 AND is_deleted = false RETURNING *`,
      [status, id]
    );
    if (rows.length === 0) return res.status(404).json({ error: 'Evaluation not found or deleted.' });
    
    const { rows: stRows } = await supabase.pool.query(
      `SELECT s.name FROM students s JOIN evaluations e ON e.student_id = s.id WHERE e.id = $1`,
      [id]
    );
    const studentName = stRows[0] ? stRows[0].name : 'Unknown';
    await logActivity(req.user.id, 'UPDATE', 'evaluation', id, `Updated status to ${status} for student: ${studentName}`);
    res.status(200).json({ message: 'Status updated successfully', data: rows[0] });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// 4. Recycle Bin
router.get('/recycle-bin', async (req, res) => {
  try {
    const { type } = req.query;
    let results = [];
    if (!type || type === 'evaluation') {
      const { rows } = await supabase.pool.query(
        `SELECT e.id, st.name as student_name, e.deleted_at, e.created_at 
         FROM evaluations e 
         JOIN students st ON e.student_id = st.id
         WHERE e.is_deleted = true 
         ORDER BY e.deleted_at DESC`
      );
      for (const item of rows) {
        results.push({ id: item.id, name: `${item.student_name} (Evaluation Form)`, type: 'evaluation', deleted_at: item.deleted_at, created_at: item.created_at });
      }
    }
    if (!type || type === 'faculty') {
      const { rows } = await supabase.pool.query(
        `SELECT id, name, deleted_at, created_at FROM faculties WHERE is_deleted = true ORDER BY deleted_at DESC`
      );
      for (const item of rows) {
        results.push({ id: item.id, name: `${item.name} (Faculty)`, type: 'faculty', deleted_at: item.deleted_at, created_at: item.created_at });
      }
    }
    if (!type || type === 'department') {
      const { rows } = await supabase.pool.query(
        `SELECT d.id, d.name, d.deleted_at, d.created_at, f.name as fac_name FROM departments d LEFT JOIN faculties f ON f.id = d.faculty_id WHERE d.is_deleted = true ORDER BY d.deleted_at DESC`
      );
      for (const item of rows) {
        results.push({ id: item.id, name: `${item.name} (Department of ${item.fac_name || 'Unknown'})`, type: 'department', deleted_at: item.deleted_at, created_at: item.created_at });
      }
    }
    if (!type || type === 'user') {
      const { rows } = await supabase.pool.query(
        `SELECT id, full_name, email, deleted_at, created_at FROM users WHERE is_deleted = true ORDER BY deleted_at DESC`
      );
      for (const item of rows) {
        results.push({ id: item.id, name: `${item.full_name} (${item.email} - User)`, type: 'user', deleted_at: item.deleted_at, created_at: item.created_at });
      }
    }
    results.sort((a, b) => new Date(b.deleted_at) - new Date(a.deleted_at));
    res.status(200).json(results);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// 5. Restore
router.patch('/recycle-bin/:id/restore', requireRole(['admin']), async (req, res) => {
  try {
    const { id } = req.params;
    const { type } = req.query;
    if (!['evaluation', 'faculty', 'department', 'user'].includes(type)) return res.status(400).json({ error: 'Invalid type.' });
    const tableMap = { evaluation: 'evaluations', faculty: 'faculties', department: 'departments', user: 'users' };
    const table = tableMap[type];
    
    let label = id;
    if (type === 'evaluation') {
      const { rows: stRows } = await supabase.pool.query(
        `SELECT s.name FROM students s JOIN evaluations e ON e.student_id = s.id WHERE e.id = $1`,
        [id]
      );
      if (stRows[0]) label = stRows[0].name;
    } else {
      const { rows } = await supabase.pool.query(`SELECT * FROM ${table} WHERE id = $1`, [id]);
      if (rows.length > 0) {
        label = rows[0].name || rows[0].full_name || id;
      }
    }

    await supabase.pool.query(`UPDATE ${table} SET is_deleted = false, deleted_at = NULL WHERE id = $1`, [id]);
    await logActivity(req.user.id, 'RESTORE', type, id, `Restored soft-deleted ${type}: ${label}`);
    res.status(200).json({ message: `${type} restored successfully.` });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// 6. Purge
router.delete('/recycle-bin/:id/purge', requireRole(['admin']), async (req, res) => {
  try {
    const { id } = req.params;
    const { type } = req.query;
    if (!['evaluation', 'faculty', 'department', 'user'].includes(type)) return res.status(400).json({ error: 'Invalid type.' });
    const tableMap = { evaluation: 'evaluations', faculty: 'faculties', department: 'departments', user: 'users' };
    const table = tableMap[type];
    
    let label = id;
    if (type === 'evaluation') {
      const { rows: stRows } = await supabase.pool.query(
        `SELECT s.name FROM students s JOIN evaluations e ON e.student_id = s.id WHERE e.id = $1`,
        [id]
      );
      if (stRows[0]) label = stRows[0].name;
    } else {
      const { rows } = await supabase.pool.query(`SELECT * FROM ${table} WHERE id = $1`, [id]);
      if (rows.length > 0) {
        label = rows[0].name || rows[0].full_name || id;
      }
    }

    await supabase.pool.query(`DELETE FROM ${table} WHERE id = $1`, [id]);
    await logActivity(req.user.id, 'PURGE', type, id, `Permanently purged ${type}: ${label}`);
    res.status(200).json({ message: `${type} permanently deleted.` });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// 7. Users
router.get('/users', async (req, res) => {
  try {
    const { rows } = await supabase.pool.query('SELECT * FROM users ORDER BY created_at DESC');
    res.status(200).json(rows);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// 7b. Create new admin/staff user
router.post('/users', requireRole(['admin']), async (req, res) => {
  try {
    const { email, password, full_name, role } = req.body;
    if (!email || !password || !full_name) return res.status(400).json({ error: 'Email, password, and full name are required.' });
    if (!['admin', 'staff', 'student'].includes(role)) return res.status(400).json({ error: 'Role must be admin, staff, or student.' });
    if (password.length < 6) return res.status(400).json({ error: 'Password must be at least 6 characters.' });

    const { data: authData, error: authError } = await supabase.auth.signUp({ email, password });
    if (authError) throw authError;
    if (!authData.user) return res.status(400).json({ error: 'Auth signup failed' });

    await supabase.pool.query(
      'INSERT INTO users (id, email, password, full_name, role) VALUES ($1, $2, $3, $4, $5)',
      [authData.user.id, email, password, full_name, role]
    );
    await logActivity(req.user.id, 'CREATE', 'user', authData.user.id, `Created ${role} user: ${full_name} (${email})`);
    res.status(201).json({ message: `${role} user created successfully.` });
  } catch (err) {
    if (err.message?.includes('already registered') || err.code === '23505') return res.status(400).json({ error: 'Email already registered.' });
    res.status(400).json({ error: err.message });
  }
});

// 8. Update user details
router.put('/users/:id', requireRole(['admin']), async (req, res) => {
  try {
    const { id } = req.params;
    const { full_name, email, role } = req.body;
    if (!['student', 'admin', 'staff'].includes(role)) return res.status(400).json({ error: 'Invalid role.' });
    const { rows } = await supabase.pool.query('SELECT full_name, email, role FROM users WHERE id = $1', [id]);
    if (rows.length === 0) return res.status(404).json({ error: 'User not found.' });
    await supabase.pool.query('UPDATE users SET full_name = $1, email = $2, role = $3 WHERE id = $4', [full_name, email, role, id]);
    await logActivity(req.user.id, 'UPDATE', 'user', id, `Updated user: ${full_name} (${email})`);
    res.status(200).json({ message: 'User updated successfully.' });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// 9. Role change
router.put('/users/:id/role', requireRole(['admin']), async (req, res) => {
  try {
    const { id } = req.params;
    const { role } = req.body;
    if (!['student', 'admin', 'staff'].includes(role)) return res.status(400).json({ error: 'Invalid role.' });
    const { rows } = await supabase.pool.query('SELECT full_name, email, role FROM users WHERE id = $1', [id]);
    if (rows.length === 0) return res.status(404).json({ error: 'User not found.' });
    await supabase.pool.query('UPDATE users SET role = $1 WHERE id = $2', [role, id]);
    await logActivity(req.user.id, 'ROLE_CHANGE', 'user', id, `Changed role of ${rows[0].full_name} from ${rows[0].role} to ${role}`);
    res.status(200).json({ message: 'User role updated successfully.' });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// 9. Deactivate user
router.delete('/users/:id', requireRole(['admin']), async (req, res) => {
  try {
    const { id } = req.params;
    if (id === req.user.id) return res.status(400).json({ error: 'Cannot deactivate yourself.' });
    const { rows } = await supabase.pool.query('SELECT full_name, email, is_deleted FROM users WHERE id = $1', [id]);
    if (rows.length === 0) return res.status(404).json({ error: 'User not found.' });
    if (rows[0].is_deleted) return res.status(400).json({ error: 'Already deactivated.' });
    await supabase.pool.query('UPDATE users SET is_deleted = true, deleted_at = NOW() WHERE id = $1', [id]);
    await logActivity(req.user.id, 'DELETE', 'user', id, `Deactivated user: ${rows[0].full_name}`);
    res.status(200).json({ message: 'User deactivated.' });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// 10. Audit logs
router.get('/logs', async (req, res) => {
  try {
    const { rows } = await supabase.pool.query(
      `SELECT al.*, json_build_object('id', u.id, 'full_name', u.full_name, 'email', u.email) as users
       FROM activity_logs al LEFT JOIN users u ON u.id = al.user_id ORDER BY al.timestamp DESC`
    );
    res.status(200).json(rows);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// 11. Schools analytics - from evaluations grouped by school_name
router.get('/schools', async (req, res) => {
  try {
    const { rows } = await supabase.pool.query(
      `SELECT s.name, COUNT(*) as total_students
       FROM evaluations e
       JOIN students st ON e.student_id = st.id
       JOIN schools s ON st.school_id = s.id
       WHERE e.is_deleted = false
       GROUP BY s.name
       ORDER BY total_students DESC`
    );
    res.status(200).json({ schools: rows, topThree: rows.slice(0, 3) });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// 11b. Schools from schools table
router.get('/schools-table', async (req, res) => {
  try {
    const { rows } = await supabase.pool.query(
      `SELECT s.*, COUNT(e.id) as total_students
       FROM schools s 
       LEFT JOIN students st ON st.school_id = s.id
       LEFT JOIN evaluations e ON e.student_id = st.id AND e.is_deleted = false
       WHERE s.is_deleted = false
       GROUP BY s.id ORDER BY s.name ASC`
    );
    res.status(200).json(rows);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// 12. Permanently delete all evaluations and students (database will be empty of data)
router.delete('/evaluations/delete-all', requireRole(['admin']), async (req, res) => {
  try {
    const { rows } = await supabase.pool.query('DELETE FROM evaluations RETURNING id');
    const evalCount = rows.length;
    const { rows: stRows } = await supabase.pool.query('DELETE FROM students RETURNING id');
    const stuCount = stRows.length;
    await supabase.pool.query('DELETE FROM activity_logs');
    await logActivity(req.user.id, 'DELETE_ALL', 'evaluation', req.user.id, `Permanently deleted ${evalCount} evaluation(s) and ${stuCount} student(s)`);
    res.status(200).json({ message: `${evalCount} evaluation(s) and ${stuCount} student(s) permanently deleted. Database is now empty.` });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// 14. Truncate
router.delete('/evaluations/truncate', requireRole(['admin']), async (req, res) => {
  try {
    await supabase.pool.query('TRUNCATE TABLE evaluations CASCADE');
    await supabase.pool.query('TRUNCATE TABLE activity_logs CASCADE');
    res.status(200).json({ message: 'Truncated all evaluations and logs.' });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// 13. Purge all recycle bin
router.delete('/recycle-bin/purge-all', requireRole(['admin']), async (req, res) => {
  try {
    const { rows: evals } = await supabase.pool.query("DELETE FROM evaluations WHERE is_deleted = true RETURNING id");
    const { rows: facs } = await supabase.pool.query("DELETE FROM faculties WHERE is_deleted = true RETURNING id");
    const { rows: depts } = await supabase.pool.query("DELETE FROM departments WHERE is_deleted = true RETURNING id");
    const { rows: usrs } = await supabase.pool.query("DELETE FROM users WHERE is_deleted = true AND id != $1 RETURNING id", [req.user.id]);
    const total = (evals?.length || 0) + (facs?.length || 0) + (depts?.length || 0) + (usrs?.length || 0);
    await logActivity(req.user.id, 'PURGE_ALL', 'recycle_bin', req.user.id, `Purged ${total} items`);
    res.status(200).json({ message: `Purged ${total} items.` });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Students CRUD
router.get('/students', async (req, res) => {
  try {
    const { faculty_id, study_shift, school_name, search, page = 1, limit = 50 } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);
    let where = "WHERE st.is_deleted = false";
    const params = [];
    let idx = 1;
    if (faculty_id) { where += ` AND e.faculty_id = $${idx++}`; params.push(faculty_id); }
    if (study_shift) { where += ` AND e.study_shift = $${idx++}`; params.push(study_shift); }
    if (school_name) { where += ` AND s.name = $${idx++}`; params.push(school_name); }
    if (search) { where += ` AND (st.name ILIKE $${idx} OR st.phone_number ILIKE $${idx})`; params.push(`%${search}%`); idx++; }
    params.push(parseInt(limit), offset);
    const { rows } = await supabase.pool.query(`
      SELECT st.id, st.name, st.phone_number, st.graduation_year,
             s.id AS school_id, s.name AS school_name,
             e.faculty_id, f.name AS faculty_name,
             e.department_id, d.name AS department_name,
             e.study_shift, e.wants_to_study, e.status,
             e.id AS evaluation_id
      FROM students st
      LEFT JOIN schools s ON st.school_id = s.id
      LEFT JOIN evaluations e ON e.student_id = st.id AND e.is_deleted = false
      LEFT JOIN faculties f ON e.faculty_id = f.id
      LEFT JOIN departments d ON e.department_id = d.id
      ${where}
      ORDER BY st.name ASC
      LIMIT $${idx++} OFFSET $${idx}
    `, params);
    const { rows: countRows } = await supabase.pool.query(`
      SELECT COUNT(*) AS total FROM students st
      LEFT JOIN schools s ON st.school_id = s.id
      LEFT JOIN evaluations e ON e.student_id = st.id AND e.is_deleted = false
      ${where.replace(/LIMIT.*OFFSET.*$/, '')}
    `, params.slice(0, -2));
    res.json({ students: rows, total: parseInt(countRows[0]?.total || 0), page: parseInt(page), limit: parseInt(limit) });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.put('/students/:id', async (req, res) => {
  try {
    const { name, phone_number, graduation_year, school_id } = req.body;
    const { rows } = await supabase.pool.query(`
      UPDATE students SET name = $1, phone_number = $2, graduation_year = $3, school_id = $4, updated_at = NOW()
      WHERE id = $5 AND is_deleted = false RETURNING id, name, phone_number, graduation_year
    `, [name, phone_number, graduation_year, school_id, req.params.id]);
    if (!rows.length) return res.status(404).json({ error: 'Student not found' });
    await logActivity(req.user.id, 'UPDATE', 'student', req.params.id, `Updated student: ${name}`);
    res.json({ message: 'Student updated', student: rows[0] });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.delete('/students/:id', async (req, res) => {
  try {
    const { rows } = await supabase.pool.query('UPDATE students SET is_deleted = true, updated_at = NOW() WHERE id = $1 AND is_deleted = false RETURNING id, name', [req.params.id]);
    if (!rows.length) return res.status(404).json({ error: 'Student not found' });
    await logActivity(req.user.id, 'SOFT_DELETE', 'student', req.params.id, `Deleted student: ${rows[0].name}`);
    res.json({ message: 'Student deleted', student: rows[0] });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// 15. Reset all
router.delete('/reset-all', requireRole(['admin']), async (req, res) => {
  try {
    await supabase.pool.query('DELETE FROM evaluations');
    await supabase.pool.query('DELETE FROM activity_logs');
    await supabase.pool.query('DELETE FROM students');
    await supabase.pool.query('DELETE FROM schools');
    await supabase.pool.query('DELETE FROM departments');
    await supabase.pool.query('DELETE FROM faculties');
    await supabase.pool.query('DELETE FROM information_sources');
    res.status(200).json({ message: 'Database reset. All data cleared. Users preserved.' });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

module.exports = router;
