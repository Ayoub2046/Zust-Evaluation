const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

// 1. Ensure 'pg' package is installed in the backend
const backendPath = path.join(__dirname, 'backend');
try {
  require('pg');
} catch (e) {
  console.log('Installing pg driver to backend directory...');
  execSync('npm install pg', { cwd: backendPath, stdio: 'inherit' });
}

const { Client } = require(path.join(backendPath, 'node_modules', 'pg'));
require(path.join(backendPath, 'node_modules', 'dotenv')).config({ path: path.join(backendPath, '.env') });

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  console.error('Error: DATABASE_URL not found in backend/.env file.');
  process.exit(1);
}

console.log('Connecting to PostgreSQL database...');
console.log('URL:', connectionString.replace(/:[^:@]+@/, ':****@')); // Hide password in logs

const client = new Client({
  connectionString: connectionString,
  ssl: {
    rejectUnauthorized: false // Required for Supabase SSL connections
  }
});

async function run() {
  try {
    await client.connect();
    console.log('Connected successfully!');

    const sqlPath = path.join(backendPath, 'database.sql');
    console.log('Reading database.sql...');
    const sql = fs.readFileSync(sqlPath, 'utf8');

    console.log('Running database setup queries...');
    await client.query(sql);
    console.log('Database initialization completed successfully! 🎉');
  } catch (err) {
    console.error('Database setup failed:', err.message);
  } finally {
    await client.end();
  }
}

run();
