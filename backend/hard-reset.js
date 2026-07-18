require('dotenv').config();
const { Pool } = require('pg');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});

(async () => {
  try {
    const client = await pool.connect();
    try {
      console.log('--- STARTING HARD DATABASE WIPE ---');
      await client.query('TRUNCATE TABLE evaluations CASCADE');
      await client.query('TRUNCATE TABLE students CASCADE');
      await client.query('TRUNCATE TABLE departments CASCADE');
      await client.query('TRUNCATE TABLE faculties CASCADE');
      await client.query('TRUNCATE TABLE information_sources CASCADE');
      await client.query('TRUNCATE TABLE schools CASCADE');
      await client.query('TRUNCATE TABLE activity_logs CASCADE');
      console.log('✅ DATABASE WIPE COMPLETE. ALL TABLES TRUNCATED.');
    } finally {
      client.release();
    }
  } catch (err) {
    console.error('❌ Error resetting data:', err.message);
  } finally {
    await pool.end();
  }
})();
