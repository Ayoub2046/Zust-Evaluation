require('dotenv').config();
const { Pool } = require('pg');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});

const SEED_DATA = [
  {
    faculty: 'Faculty of Health Sciences',
    departments: ['Nursing', 'Midwifery', 'Nutrition', 'Public Health', 'Medical Laboratory Science']
  },
  {
    faculty: 'Faculty of Computer and Information Science',
    departments: ['Information Technology']
  },
  {
    faculty: 'Faculty of Business and Management Science',
    departments: ['Business Administration', 'Public Administration']
  },
  {
    faculty: 'Faculty of Agricultural Sciences',
    departments: ['Agriculture']
  }
];

function hashPassword(password) {
  return crypto.createHash('sha256').update(password).digest('hex');
}

(async () => {
  const client = await pool.connect();
  let logOutput = '';
  try {
    await client.query('BEGIN');

    logOutput += '--- Wiping all tables ---\n';
    await client.query('TRUNCATE TABLE evaluations CASCADE');
    await client.query('TRUNCATE TABLE students CASCADE');
    await client.query('TRUNCATE TABLE departments CASCADE');
    await client.query('TRUNCATE TABLE faculties CASCADE');
    await client.query('TRUNCATE TABLE information_sources CASCADE');
    await client.query('TRUNCATE TABLE schools CASCADE');
    await client.query('TRUNCATE TABLE activity_logs CASCADE');
    await client.query('TRUNCATE TABLE users CASCADE');

    logOutput += '--- Seeding Faculties and Departments ---\n';
    for (const entry of SEED_DATA) {
      const facRes = await client.query(
        `INSERT INTO faculties (name) VALUES ($1) RETURNING id`,
        [entry.faculty]
      );
      const facId = facRes.rows[0].id;
      for (const dept of entry.departments) {
        await client.query(
          `INSERT INTO departments (name, faculty_id) VALUES ($1, $2)`,
          [dept, facId]
        );
      }
      logOutput += `Seeded: ${entry.faculty} with ${entry.departments.length} departments\n`;
    }

    logOutput += '--- Seeding Admin User ---\n';
    const adminEmail = 'admin@zamzam.edu';
    const adminPasswordHashed = hashPassword('admin123Password');
    const adminFullName = 'System Administrator';

    await client.query(
      'INSERT INTO users (email, password, full_name, role) VALUES ($1, $2, $3, $4)',
      [adminEmail, adminPasswordHashed, adminFullName, 'admin']
    );
    logOutput += `Seeded Admin: ${adminEmail}\n`;

    await client.query('COMMIT');
    logOutput += '=== RESET AND SEED SUCCESS ===\n';
  } catch (err) {
    await client.query('ROLLBACK');
    logOutput += '=== RESET AND SEED FAILED ===\nError: ' + err.message + '\n' + err.stack;
  } finally {
    client.release();
    await pool.end();
    fs.writeFileSync(path.join(__dirname, 'reset-and-seed.log'), logOutput);
  }
})();
