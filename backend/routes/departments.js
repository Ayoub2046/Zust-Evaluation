const express = require('express');
const router = express.Router();
const supabase = require('../config/supabase');
const { requireAuth, requireRole } = require('../middleware/auth');
const { logActivity } = require('../utils/logger');

// 1. Public: Get all active departments (optional filter by faculty_id)
router.get('/', async (req, res) => {
  try {
    const { faculty_id } = req.query;

    let query = supabase
      .from('departments')
      .select(`
        *,
        faculties (id, name)
      `)
      .eq('is_deleted', false)
      .order('name', { ascending: true });

    if (faculty_id) {
      query = query.eq('faculty_id', faculty_id);
    }

    const { data, error } = await query;
    if (error) throw error;

    res.status(200).json(data);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// 2. Admin/Staff: Create a department
router.post('/', requireAuth, requireRole(['admin', 'staff']), async (req, res) => {
  try {
    const { name, faculty_id } = req.body;
    if (!name || !faculty_id) {
      return res.status(400).json({ error: 'Department name and faculty ID are required.' });
    }

    const { data, error } = await supabase
      .from('departments')
      .insert([{ name, faculty_id, is_deleted: false }])
      .select();

    if (error) throw error;

    const dept = data[0];
    await logActivity(req.user.id, 'CREATE', 'department', dept.id, `Created department: ${name}`);

    res.status(201).json({ message: 'Department created successfully', data: dept });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// 3. Admin/Staff: Update a department
router.put('/:id', requireAuth, requireRole(['admin', 'staff']), async (req, res) => {
  try {
    const { id } = req.params;
    const { name, faculty_id } = req.body;

    if (!name || !faculty_id) {
      return res.status(400).json({ error: 'Department name and faculty ID are required.' });
    }

    const { data, error } = await supabase
      .from('departments')
      .update({ name, faculty_id })
      .eq('id', id)
      .eq('is_deleted', false)
      .select();

    if (error) throw error;
    if (data.length === 0) {
      return res.status(404).json({ error: 'Department not found or deleted.' });
    }

    await logActivity(req.user.id, 'UPDATE', 'department', id, `Updated department to name: ${name}`);

    res.status(200).json({ message: 'Department updated successfully', data: data[0] });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// 4. Admin Only: Soft delete a department
router.delete('/:id', requireAuth, requireRole(['admin']), async (req, res) => {
  try {
    const { id } = req.params;

    // Check if it exists
    const { data: dept, error: getError } = await supabase
      .from('departments')
      .select('name, is_deleted')
      .eq('id', id)
      .single();

    if (getError || !dept) {
      return res.status(404).json({ error: 'Department not found.' });
    }

    if (dept.is_deleted) {
      return res.status(400).json({ error: 'Department is already deleted.' });
    }

    // Soft delete
    const { error: deleteError } = await supabase
      .from('departments')
      .update({
        is_deleted: true,
        deleted_at: new Date().toISOString()
      })
      .eq('id', id);

    if (deleteError) throw deleteError;

    await logActivity(req.user.id, 'DELETE', 'department', id, `Soft-deleted department: ${dept.name}`);

    res.status(200).json({ message: 'Department soft-deleted successfully.' });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

module.exports = router;
