require('dotenv').config();
const { Pool } = require('pg');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DATABASE_URL && process.env.DATABASE_URL.includes('supabase')
    ? { rejectUnauthorized: false }
    : false
});

function hashPassword(password) {
  return crypto.createHash('sha256').update(password).digest('hex');
}

(async () => {
  console.log('🔄 Connecting to PostgreSQL database...');
  const client = await pool.connect();
  
  try {
    // 1. Check and back up existing users
    let existingUsers = [];
    try {
      const { rows } = await client.query('SELECT email, password, full_name, role FROM users');
      existingUsers = rows;
      console.log(`👤 Found ${existingUsers.length} existing users to preserve.`);
    } catch (e) {
      console.log('ℹ️ No users table found or could not read users. Seeding default admin user.');
    }

    if (existingUsers.length === 0) {
      existingUsers.push({
        email: 'admin@zamzam.edu',
        password: hashPassword('admin123'),
        full_name: 'System Administrator',
        role: 'admin'
      });
      console.log('➕ Added default admin user credentials (admin@zamzam.edu / admin123) to seed.');
    }

    // 2. Read database.sql schema
    const schemaPath = path.join(__dirname, 'database.sql');
    console.log(`📄 Reading schema from ${schemaPath}...`);
    const sql = fs.readFileSync(schemaPath, 'utf8');

    // 3. Execute the schema (drops and recreates tables)
    console.log('⚙️ Recreating database schema...');
    await client.query('BEGIN');
    await client.query(sql);
    
    // 4. Restore/insert users
    console.log('📥 Restoring users...');
    for (const user of existingUsers) {
      await client.query(
        `INSERT INTO users (email, password, full_name, role) 
         VALUES ($1, $2, $3, $4) 
         ON CONFLICT (email) DO NOTHING`,
        [user.email, user.password, user.full_name, user.role]
      );
    }
    
    await client.query('COMMIT');
    console.log('✅ Database setup completed successfully!');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('❌ Database setup failed:', err.message);
  } finally {
    client.release();
    await pool.end();
  }
})();
