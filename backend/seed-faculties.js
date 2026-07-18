require('dotenv').config();
const { Pool } = require('pg');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});

// The EXACT 4 faculties and 9 departments — no more, no less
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
  },
  {
    faculty: 'Others',
    departments: ['Others']
  }
];

(async () => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    for (const entry of SEED_DATA) {
      const facRes = await client.query(
        `INSERT INTO faculties (name) VALUES ($1) ON CONFLICT (name) DO UPDATE SET name = EXCLUDED.name RETURNING id`,
        [entry.faculty]
      );
      const facId = facRes.rows[0].id;
      for (const dept of entry.departments) {
        await client.query(
          `INSERT INTO departments (name, faculty_id) VALUES ($1, $2) ON CONFLICT (name, faculty_id) DO UPDATE SET name = EXCLUDED.name`,
          [dept, facId]
        );
      }
      console.log(`✅ Seeded: ${entry.faculty} (${entry.departments.length} departments)`);
    }

    await client.query('COMMIT');
    console.log('\n🎉 DONE — Missing faculties and departments added.');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('❌ Seed failed:', err.message);
  } finally {
    client.release();
    await pool.end();
  }
})();
