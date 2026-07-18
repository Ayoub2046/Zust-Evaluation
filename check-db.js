const { Client } = require('pg');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, 'backend', '.env') });

async function run() {
  const client = new Client({
    connectionString: process.env.DATABASE_URL
  });
  try {
    await client.connect();
    console.log('Connected to database!');
    
    const { rows: schoolCounts } = await client.query(`
      SELECT s.id, s.name, COUNT(st.id) as student_count 
      FROM schools s 
      LEFT JOIN students st ON st.school_id = s.id 
      GROUP BY s.id, s.name
    `);
    console.log('\n--- Schools in Database ---');
    console.table(schoolCounts);

    const { rows: students } = await client.query(`
      SELECT st.id, st.name, st.phone_number, s.name as school_name 
      FROM students st 
      LEFT JOIN schools s ON st.school_id = s.id 
      LIMIT 10
    `);
    console.log('\n--- Sample Students ---');
    console.table(students);

    const { rows: totalEvals } = await client.query(`
      SELECT COUNT(*) as total_evals FROM evaluations
    `);
    console.log(`\nTotal evaluations: ${totalEvals[0].total_evals}`);

  } catch (err) {
    console.error('Error:', err.message);
  } finally {
    await client.end();
  }
}

run();
