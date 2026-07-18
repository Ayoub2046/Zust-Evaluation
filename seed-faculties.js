/**
 * seed-faculties.js
 * Seeds the 9 official ZUST departments under 4 faculties.
 * Run from root: node seed-faculties.js
 */
const path = require('path');
const { Client } = require(path.join(__dirname, 'backend', 'node_modules', 'pg'));
require(path.join(__dirname, 'backend', 'node_modules', 'dotenv')).config({ path: path.join(__dirname, 'backend', '.env') });

const client = new Client({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});

const SEED_DATA = [
  {
    faculty: 'Faculty of Computing & Technology',
    departments: ['Department of Information Technology']
  },
  {
    faculty: 'Faculty of Health Sciences',
    departments: [
      'Department of Midwifery',
      'Department of Nursing',
      'Department of Public Health',
      'Department of Nutrition',
      'Department of Medical Laboratory'
    ]
  },
  {
    faculty: 'Faculty of Business & Administration',
    departments: [
      'Department of Business Administration',
      'Department of Public Administration'
    ]
  },
  {
    faculty: 'Faculty of Agriculture',
    departments: ['Department of Agriculture']
  }
];

async function run() {
  await client.connect();
  console.log('✅ Connected to database.\n');

  let facInserted = 0, deptInserted = 0, skipped = 0;

  for (const { faculty, departments } of SEED_DATA) {
    // Upsert faculty
    let facultyId;
    const existing = await client.query('SELECT id FROM faculties WHERE name = $1', [faculty]);
    if (existing.rows.length > 0) {
      facultyId = existing.rows[0].id;
      console.log(`  ⏩ Faculty already exists: "${faculty}"`);
    } else {
      const res = await client.query(
        'INSERT INTO faculties (name) VALUES ($1) RETURNING id',
        [faculty]
      );
      facultyId = res.rows[0].id;
      facInserted++;
      console.log(`  ✅ Created faculty: "${faculty}"`);
    }

    for (const dept of departments) {
      const dExisting = await client.query(
        'SELECT id FROM departments WHERE name = $1',
        [dept]
      );
      if (dExisting.rows.length > 0) {
        skipped++;
        console.log(`     ⏩ Department already exists: "${dept}"`);
      } else {
        await client.query(
          'INSERT INTO departments (name, faculty_id) VALUES ($1, $2)',
          [dept, facultyId]
        );
        deptInserted++;
        console.log(`     ✅ Created department: "${dept}"`);
      }
    }
  }

  console.log(`\n========================================`);
  console.log(`🎉 Seeding complete!`);
  console.log(`   Faculties created : ${facInserted}`);
  console.log(`   Departments created: ${deptInserted}`);
  console.log(`   Already existed   : ${skipped}`);
  console.log(`========================================\n`);

  await client.end();
}

run().catch(err => { console.error('❌ Seed error:', err.message); client.end(); });
