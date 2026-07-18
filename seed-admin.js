const path = require('path');
const { Client } = require(path.join(__dirname, 'backend', 'node_modules', 'pg'));
const crypto = require('crypto');
require(path.join(__dirname, 'backend', 'node_modules', 'dotenv')).config({ path: path.join(__dirname, 'backend', '.env') });

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  console.error('Error: DATABASE_URL not found in backend/.env file.');
  process.exit(1);
}

const client = new Client({
  connectionString: connectionString,
  ssl: {
    rejectUnauthorized: false
  }
});

function hashPassword(password) {
  return crypto.createHash('sha256').update(password).digest('hex');
}

async function run() {
  try {
    await client.connect();
    console.log('Connected to PostgreSQL Database.');

    // 1. Ensure schema patches are applied first
    console.log('Ensuring schema additions for local authentication exist...');
    await client.query('CREATE EXTENSION IF NOT EXISTS "uuid-ossp";');
    await client.query('ALTER TABLE users DROP CONSTRAINT IF EXISTS users_id_fkey;');
    await client.query('ALTER TABLE users ALTER COLUMN id SET DEFAULT gen_random_uuid();');
    await poolQuerySilent(client, 'ALTER TABLE users ADD COLUMN IF NOT EXISTS password TEXT;');

    // 2. Setup Default Admin Account
    const adminEmail = 'admin@zamzam.edu';
    const adminPasswordPlain = 'admin123Password';
    const adminPasswordHashed = hashPassword(adminPasswordPlain);
    const adminFullName = 'System Administrator';

    console.log(`Checking if admin account (${adminEmail}) exists...`);
    const checkRes = await client.query('SELECT * FROM users WHERE email = $1', [adminEmail]);

    if (checkRes.rows.length > 0) {
      console.log('Admin user already exists. Updating credentials...');
      await client.query(
        'UPDATE users SET password = $1, role = $2, is_deleted = false, full_name = $3 WHERE email = $4',
        [adminPasswordHashed, 'admin', adminFullName, adminEmail]
      );
    } else {
      console.log('Admin user does not exist. Creating new account...');
      await client.query(
        'INSERT INTO users (email, password, full_name, role) VALUES ($1, $2, $3, $4)',
        [adminEmail, adminPasswordHashed, adminFullName, 'admin']
      );
    }

    console.log('\n======================================================');
    console.log('🎉 Admin Seed Completed Successfully!');
    console.log(`📧 Email:    ${adminEmail}`);
    console.log(`🔑 Password: ${adminPasswordPlain}`);
    console.log('======================================================\n');

  } catch (err) {
    console.error('❌ Seeding failed:', err.message);
  } finally {
    await client.end();
  }
}

async function poolQuerySilent(client, sql) {
  try {
    await client.query(sql);
  } catch (e) {
    // Ignore errors for already existing column or type modifications
  }
}

run();
