const express = require('express');
const router = express.Router();
const supabase = require('../config/supabase');
const { requireAuth } = require('../middleware/auth');

// Register Endpoint
router.post('/register', async (req, res) => {
  try {
    const { email, password, full_name, phone_number, school_name, graduation_year, role } = req.body;

    if (!email || !password || !full_name) {
      return res.status(400).json({ error: 'Email, password, and full name are required.' });
    }

    // 1. Sign up user in Supabase Auth
    const { data: authData, error: authError } = await supabase.auth.signUp({
      email,
      password,
    });

    if (authError) throw authError;

    if (!authData.user) {
      return res.status(400).json({ error: 'Auth signup failed' });
    }

    // 2. Determine role - first user can be admin, or default to student
    // For demo purposes, if specific roles are sent we can use them, default to 'student'
    const targetRole = role || 'student';

    // 3. Create profile in our custom 'users' table
    const { error: profileError } = await supabase
      .from('users')
      .insert([
        {
          id: authData.user.id,
          email,
          full_name,
          role: targetRole,
          is_deleted: false
        }
      ]);

    if (profileError) {
      console.error("Profile creation error in custom DB:", profileError);
      // We should delete or log it. Since the user in auth is created, we return it but warn
    }

    // If student parameters are supplied, we can also store them in evaluations or update details
    // But since evaluations are separate, student info is gathered when they fill out the form

    res.status(201).json({ 
      message: 'Registration successful', 
      user: {
        id: authData.user.id,
        email,
        full_name,
        role: targetRole
      }
    });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Login Endpoint
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }

    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) throw error;

    if (data.user.is_deleted) {
      return res.status(403).json({ error: "Your account has been deactivated." });
    }

    res.status(200).json({
      message: 'Login successful',
      session: data.session,
      user: {
        id: data.user.id,
        email: data.user.email,
        full_name: data.user.full_name,
        role: data.user.role
      }
    });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Get current profile info
router.get('/me', requireAuth, (req, res) => {
  res.json({ user: req.user });
});

module.exports = router;
