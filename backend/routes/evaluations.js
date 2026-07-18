const express = require('express');
const router = express.Router();
const supabase = require('../config/supabase');
const { requireAuth } = require('../middleware/auth');
const { logActivity } = require('../utils/logger');

// ── Normalize "How Heard" source — strictly maps to the 5 requested categories
function normalizeSource(raw) {
  if (!raw) return 'Other';
  const s = String(raw).toLowerCase().trim().replace(/[\s_\-]/g, '');
  
  // 1. School Visit Program
  if (s.includes('school') || s.includes('visit') || s.includes('program') || s.includes('dugsi') || s.includes('dugsiga')) {
    return 'School Visit Program';
  }
  
  // 2. Social Media
  if (s.includes('facebook') || s.includes('fb') || s.includes('whatsapp') || s.includes('what') || 
      s.includes('instagram') || s.includes('insta') || s.includes('tiktok') || s.includes('tik') || 
      s.includes('social') || s.includes('media') || s.includes('online') || s.includes('internet') || 
      s.includes('website') || s.includes('web') || s.includes('telegram') || s.includes('snapchat')) {
    return 'Social Media';
  }
  
  // 3. Friends/Relatives
  if (s.includes('friend') || s.includes('relative') || s.includes('asxaab') || s.includes('saaxiib') || 
      s.includes('family') || s.includes('ehel') || s.includes('qoys') || s.includes('parent') || 
      s.includes('brother') || s.includes('sister') || s.includes('referred') || s.includes('people') || 
      s.includes('wadaag') || s.includes('xiriir')) {
    return 'Friends/Relatives';
  }
  
  // 4. Advertisement
  if (s.includes('ad') || s.includes('advert') || s.includes('poster') || s.includes('billboard') || 
      s.includes('tv') || s.includes('television') || s.includes('radio') || s.includes('flyer') || 
      s.includes('brochure') || s.includes('faafin') || s.includes('dariqa') || s.includes('bandhig')) {
    return 'Advertisement';
  }
  
  // 5. Other
  return 'Other';
}

// 1. Submit a new evaluation form (Public or Authenticated)
router.post('/', async (req, res) => {
  try {
    const {
      student_name, phone_number, school_name, graduation_year,
      date_of_visit, wants_to_study, yes_reasons, no_reasons, other_reason_text,
      faculty_id, department_id, study_shift, heard_about_source, comments,
      submitted_by
    } = req.body;

    if (!student_name || !phone_number) {
      return res.status(400).json({ error: 'Student name and phone number are required.' });
    }

    const payload = {
      student_name,
      phone_number,
      school_name,
      graduation_year: graduation_year ? parseInt(graduation_year) : null,
      date_of_visit: date_of_visit || new Date().toISOString().split('T')[0],
      wants_to_study: wants_to_study === true || wants_to_study === 'true',
      yes_reasons: Array.isArray(yes_reasons) ? yes_reasons : [],
      no_reasons: Array.isArray(no_reasons) ? no_reasons : [],
      other_reason_text: other_reason_text || null,
      faculty_id: faculty_id || null,
      department_id: department_id || null,
      study_shift: study_shift || 'full_time',
      heard_about_source: normalizeSource(heard_about_source),
      comments: comments || null,
      submitted_by: submitted_by || null,
      status: 'pending',
      is_deleted: false
    };

    const { data, error } = await supabase
      .from('evaluations')
      .insert([payload])
      .select();

    if (error) throw error;

    const evaluation = data[0];
    
    // Log the creation
    await logActivity(
      submitted_by || null,
      'CREATE',
      'evaluation',
      evaluation.id,
      `Submitted evaluation for ${student_name}`
    );

    res.status(201).json({ message: 'Evaluation submitted successfully', data: evaluation });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// 2. Fetch logged-in user's own submissions
router.get('/mine', requireAuth, async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('evaluations')
      .select(`
        *,
        faculties (id, name),
        departments (id, name)
      `)
      .eq('submitted_by', req.user.id)
      .eq('is_deleted', false)
      .order('created_at', { ascending: false });

    if (error) throw error;
    res.status(200).json(data);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// 3. Get specific evaluation details (User's own or Admin/Staff)
router.get('/:id', requireAuth, async (req, res) => {
  try {
    const { id } = req.params;

    const { data, error } = await supabase
      .from('evaluations')
      .select(`
        *,
        faculties (id, name),
        departments (id, name)
      `)
      .eq('id', id)
      .single();

    if (error || !data) {
      return res.status(404).json({ error: 'Evaluation not found.' });
    }

    // Role check: Only admin, staff, or the submitter can view
    const isOwner = data.submitted_by === req.user.id;
    const isAdminOrStaff = ['admin', 'staff'].includes(req.user.role);

    if (!isOwner && !isAdminOrStaff) {
      return res.status(403).json({ error: 'Forbidden: Access denied.' });
    }

    res.status(200).json(data);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// 4. Update own evaluation (only when status is 'pending')
router.put('/:id', requireAuth, async (req, res) => {
  try {
    const { id } = req.params;
    const {
      student_name, phone_number, school_name, graduation_year,
      wants_to_study, yes_reasons, no_reasons, other_reason_text,
      faculty_id, department_id, study_shift, heard_about_source, comments
    } = req.body;

    // Verify ownership and pending status
    const { data: existing, error: findError } = await supabase
      .from('evaluations')
      .select('submitted_by, status, is_deleted')
      .eq('id', id)
      .single();

    if (findError || !existing) {
      return res.status(404).json({ error: 'Evaluation not found.' });
    }

    if (existing.is_deleted) {
      return res.status(400).json({ error: 'Cannot modify a deleted evaluation.' });
    }

    if (existing.submitted_by !== req.user.id) {
      return res.status(403).json({ error: 'Forbidden: You do not own this evaluation.' });
    }

    if (existing.status !== 'pending') {
      return res.status(400).json({ error: 'Cannot modify evaluation once it is no longer pending.' });
    }

    const payload = {
      student_name,
      phone_number,
      school_name,
      graduation_year: graduation_year ? parseInt(graduation_year) : null,
      wants_to_study: wants_to_study === true || wants_to_study === 'true',
      yes_reasons: Array.isArray(yes_reasons) ? yes_reasons : [],
      no_reasons: Array.isArray(no_reasons) ? no_reasons : [],
      other_reason_text: other_reason_text || null,
      faculty_id: faculty_id || null,
      department_id: department_id || null,
      study_shift: study_shift || 'full_time',
      heard_about_source: normalizeSource(heard_about_source),
      comments: comments || null,
      updated_at: new Date().toISOString()
    };

    const { data, error } = await supabase
      .from('evaluations')
      .update(payload)
      .eq('id', id)
      .select();

    if (error) throw error;

    await logActivity(
      req.user.id,
      'UPDATE',
      'evaluation',
      id,
      `Updated pending evaluation details`
    );

    res.status(200).json({ message: 'Evaluation updated successfully', data: data[0] });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// 5. Soft-delete own evaluation (only when status is 'pending')
router.delete('/:id', requireAuth, async (req, res) => {
  try {
    const { id } = req.params;

    // Verify ownership and status
    const { data: existing, error: findError } = await supabase
      .from('evaluations')
      .select('submitted_by, status, is_deleted')
      .eq('id', id)
      .single();

    if (findError || !existing) {
      return res.status(404).json({ error: 'Evaluation not found.' });
    }

    if (existing.is_deleted) {
      return res.status(400).json({ error: 'Evaluation is already deleted.' });
    }

    const isAdmin = req.user.role === 'admin';
    const isOwner = existing.submitted_by === req.user.id;

    if (!isOwner && !isAdmin) {
      return res.status(403).json({ error: 'Forbidden: Access denied.' });
    }

    if (isOwner && existing.status !== 'pending') {
      return res.status(400).json({ error: 'Students can only delete pending evaluations.' });
    }

    // Perform soft-delete
    const { error: deleteError } = await supabase
      .from('evaluations')
      .update({
        is_deleted: true,
        deleted_at: new Date().toISOString()
      })
      .eq('id', id);

    if (deleteError) throw deleteError;

    await logActivity(
      req.user.id,
      'DELETE',
      'evaluation',
      id,
      `Soft-deleted evaluation (Status: ${existing.status})`
    );

    res.status(200).json({ message: 'Evaluation soft-deleted successfully.' });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

module.exports = router;
