require('dotenv').config();
const {Pool} = require('pg');
const p = new Pool({connectionString: process.env.DATABASE_URL, ssl: {rejectUnauthorized: false}});
(async () => {
  let r = await p.query("SELECT column_name FROM information_schema.columns WHERE table_name = 'faculties' ORDER BY ordinal_position");
  console.log('faculties columns:', r.rows.map(c => c.column_name).join(', '));
  r = await p.query("SELECT * FROM faculties");
  console.log('faculties data:', JSON.stringify(r.rows));
  r = await p.query("SELECT column_name FROM information_schema.columns WHERE table_name = 'departments' ORDER BY ordinal_position");
  console.log('departments columns:', r.rows.map(c => c.column_name).join(', '));
  r = await p.query("SELECT * FROM departments");
  console.log('departments data:', JSON.stringify(r.rows));
  p.end();
})();
