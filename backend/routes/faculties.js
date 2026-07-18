const express = require('express');
const router = express.Router();
const supabase = require('../config/supabase');
const { requireAuth, requireRole } = require('../middleware/auth');
const { logActivity } = require('../utils/logger');

// 1. Public: Get all active faculties
router.get('/', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('faculties')
      .select('*')
      .eq('is_deleted', false)
      .order('name', { ascending: true });

    if (error) throw error;
    res.status(200).json(data);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// 2. Admin/Staff: Create a new faculty
router.post('/', requireAuth, requireRole(['admin', 'staff']), async (req, res) => {
  try {
    const { name } = req.body;
    if (!name) {
      return res.status(400).json({ error: 'Faculty name is required' });
    }

    const { data, error } = await supabase
      .from('faculties')
      .insert([{ name, is_deleted: false }])
      .select();

    if (error) throw error;

    const faculty = data[0];
    await logActivity(req.user.id, 'CREATE', 'faculty', faculty.id, `Created faculty: ${name}`);

    res.status(201).json({ message: 'Faculty created successfully', data: faculty });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// 3. Admin/Staff: Update a faculty name
router.put('/:id', requireAuth, requireRole(['admin', 'staff']), async (req, res) => {
  try {
    const { id } = req.params;
    const { name } = req.body;

    if (!name) {
      return res.status(400).json({ error: 'Faculty name is required' });
    }

    const { data, error } = await supabase
      .from('faculties')
      .update({ name })
      .eq('id', id)
      .eq('is_deleted', false)
      .select();

    if (error) throw error;
    if (data.length === 0) {
      return res.status(404).json({ error: 'Faculty not found or deleted.' });
    }

    await logActivity(req.user.id, 'UPDATE', 'faculty', id, `Updated faculty name to: ${name}`);

    res.status(200).json({ message: 'Faculty updated successfully', data: data[0] });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// 4. Admin Only: Soft delete a faculty
router.delete('/:id', requireAuth, requireRole(['admin']), async (req, res) => {
  try {
    const { id } = req.params;

    // Check if faculty exists and fetch name
    const { data: faculty, error: getError } = await supabase
      .from('faculties')
      .select('name, is_deleted')
      .eq('id', id)
      .single();

    if (getError || !faculty) {
      return res.status(404).json({ error: 'Faculty not found.' });
    }

    if (faculty.is_deleted) {
      return res.status(400).json({ error: 'Faculty is already deleted.' });
    }

    // Soft delete
    const { error: deleteError } = await supabase
      .from('faculties')
      .update({
        is_deleted: true,
        deleted_at: new Date().toISOString()
      })
      .eq('id', id);

    if (deleteError) throw deleteError;

    // Soft delete all associated departments automatically
    const { error: deptDeleteError } = await supabase
      .from('departments')
      .update({
        is_deleted: true,
        deleted_at: new Date().toISOString()
      })
      .eq('faculty_id', id);

    if (deptDeleteError) {
      console.error("Warning: Failed to soft-delete dependent departments:", deptDeleteError);
    }

    await logActivity(
      req.user.id,
      'DELETE',
      'faculty',
      id,
      `Soft-deleted faculty: ${faculty.name} and its departments`
    );

    res.status(200).json({ message: 'Faculty soft-deleted successfully.' });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

module.exports = router;
