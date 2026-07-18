const supabase = require('../config/supabase');

/**
 * Middleware to verify Supabase JWT token and attach user to req
 */
async function requireAuth(req, res, next) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Unauthorized: Missing token' });
    }

    const token = authHeader.split(' ')[1];
    
    // Verify the JWT token with Supabase auth
    const { data: { user }, error } = await supabase.auth.getUser(token);

    if (error || !user) {
      return res.status(401).json({ error: 'Unauthorized: Invalid token' });
    }

    // Fetch custom profile/role information
    const { data: profile, error: dbError } = await supabase
      .from('users')
      .select('id, email, full_name, role, is_deleted')
      .eq('id', user.id)
      .single();

    if (dbError || !profile) {
      return res.status(401).json({ error: 'Unauthorized: User profile not found' });
    }

    if (profile.is_deleted) {
      return res.status(403).json({ error: 'Account disabled. Contact administration.' });
    }

    req.user = profile;
    next();
  } catch (err) {
    console.error("Auth Middleware Error:", err);
    res.status(500).json({ error: 'Internal Server Error during authentication' });
  }
}

/**
 * Middleware to restrict access to specific roles
 * @param {Array<string>} roles - Allowed roles e.g. ['admin', 'staff']
 */
function requireRole(roles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Unauthorized: Authenticate first' });
    }
    
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Forbidden: Insufficient permissions' });
    }
    
    next();
  };
}

module.exports = {
  requireAuth,
  requireRole
};
