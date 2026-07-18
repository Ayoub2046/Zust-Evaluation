const path = require('path');
const fs = require('fs');

const backendPath = path.join(__dirname, 'backend');
require(path.join(backendPath, 'node_modules', 'dotenv')).config({ path: path.join(backendPath, '.env') });

const { Client } = require(path.join(backendPath, 'node_modules', 'pg'));
const xlsx = require(path.join(backendPath, 'node_modules', 'xlsx'));

async function run() {
  console.log('🔍 Running Zamzam Admin Dashboard Diagnostics...\n');

  // Part 1: Check Excel File
  const excelFile = path.join(__dirname, 'Data Analysis - Student Perception Evaluation Form 2026- COPY.xlsx');
  console.log('--- 📄 Excel File Status ---');
  if (!fs.existsSync(excelFile)) {
    console.log(`❌ Excel file NOT found at: ${excelFile}`);
  } else {
    console.log(`✅ Excel file found at: ${excelFile}`);
    try {
      const workbook = xlsx.readFile(excelFile);
      console.log('Sheets in Excel:', workbook.SheetNames);
      
      for (const sheetName of workbook.SheetNames) {
        const sheet = workbook.Sheets[sheetName];
        const rawRows = xlsx.utils.sheet_to_json(sheet, { header: 1 });
        console.log(`\nSheet: "${sheetName}" | Total Rows: ${rawRows.length}`);
        
        if (rawRows.length > 0) {
          // Print first 2 rows to see headers and sample data
          console.log('Row 0 (Headers):', rawRows[0]);
          if (rawRows[1]) console.log('Row 1 (Sample):', rawRows[1]);
        }
      }
    } catch (err) {
      console.log('❌ Error reading Excel file:', err.message);
    }
  }

  // Part 2: Check Database
  console.log('\n--- 🗄️ Database Status ---');
  const client = new Client({
    connectionString: process.env.DATABASE_URL
  });
  try {
    await client.connect();
    console.log('✅ Connected to Postgres database!');
    
    const { rows: schoolCounts } = await client.query(`
      SELECT s.id, s.name, COUNT(st.id) as student_count 
      FROM schools s 
      LEFT JOIN students st ON st.school_id = s.id 
      GROUP BY s.id, s.name
    `);
    console.log('\nSchools and Student Counts:');
    console.table(schoolCounts);

    const { rows: students } = await client.query(`
      SELECT st.id, st.name, st.phone_number, s.name as school_name 
      FROM students st 
      LEFT JOIN schools s ON st.school_id = s.id 
      LIMIT 10
    `);
    console.log('\nSample Student Records:');
    console.table(students);

    const { rows: totalEvals } = await client.query(`
      SELECT COUNT(*) as total_evals FROM evaluations
    `);
    console.log(`\nTotal evaluation records: ${totalEvals[0].total_evals}`);

    const { rows: deletedCounts } = await client.query(`
      SELECT is_deleted, COUNT(*) as count FROM evaluations GROUP BY is_deleted
    `);
    console.log('\nEvaluations by is_deleted status:');
    console.table(deletedCounts);

    const { rows: activeEvalsDetails } = await client.query(`
      SELECT e.id as eval_id, st.name as student_name, st.phone_number, st.school_id, s.name as school_name, e.is_deleted
      FROM evaluations e
      JOIN students st ON e.student_id = st.id
      LEFT JOIN schools s ON st.school_id = s.id
      WHERE e.is_deleted = false
    `);
    console.log('\nDetailed Active Evaluations (is_deleted = false):');
    console.table(activeEvalsDetails);

  } catch (err) {
    console.log('❌ Database Error:', err.message);
  } finally {
    await client.end();
  }
}

run();
