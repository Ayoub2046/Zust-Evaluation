const supabase = require('../config/supabase');

/**
 * Log an action in the audit trail database table
 * @param {string} userId - ID of the user executing the action (null if guest/anonymous)
 * @param {string} action - Action performed (e.g. 'CREATE', 'DELETE', 'RESTORE', 'UPDATE')
 * @param {string} entityType - Entity type ('evaluation', 'faculty', 'department', 'user')
 * @param {string} entityId - ID of the target entity
 * @param {string} details - Additional textual details
 */
async function logActivity(userId, action, entityType, entityId, details = '') {
  try {
    const { error } = await supabase
      .from('activity_logs')
      .insert([
        {
          user_id: userId || null,
          action,
          entity_type: entityType,
          entity_id: entityId,
          details
        }
      ]);
    if (error) {
      console.error("Failed to insert activity log:", error);
    }
  } catch (err) {
    console.error("Activity logger error:", err);
  }
}

module.exports = { logActivity };
