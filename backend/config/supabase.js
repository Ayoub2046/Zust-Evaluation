const { Pool } = require('pg');
const crypto = require('crypto');

if (!process.env.DATABASE_URL) {
  console.error('⚠️  WARNING: DATABASE_URL is not set. Check your backend/.env file.');
}

// Initialize local database connection pool
const pool = new Pool({
  connectionString: process.env.DATABASE_URL || '',
  ssl: process.env.DATABASE_URL && process.env.DATABASE_URL.includes('supabase')
    ? { rejectUnauthorized: false }
    : false,
  // Fail fast: don't hang for 30s — surface errors immediately
  connectionTimeoutMillis: 15000, // Give up connecting after 15s
  idleTimeoutMillis: 30000,       // Release idle connections after 30s
  query_timeout: 60000,           // Cancel queries that take more than 60s
  max: 3                          // Keep pool small to avoid overwhelming Supabase pooler (max 15)
});

// Prevent pool errors from crashing the process
pool.on('error', (err) => {
  console.error('⚠️  PostgreSQL Pool Error (non-fatal):', err.message);
});


// A local JWT sign/verify using built-in crypto module
const JWT_SECRET = process.env.JWT_SECRET || 'zamzam_university_digital_eval_secret_key_2026';

function signJWT(payload) {
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const signature = crypto.createHmac('sha256', JWT_SECRET).update(`${header}.${body}`).digest('base64url');
  return `${header}.${body}.${signature}`;
}

function verifyJWT(token) {
  try {
    const [header, body, signature] = token.split('.');
    const expectedSig = crypto.createHmac('sha256', JWT_SECRET).update(`${header}.${body}`).digest('base64url');
    if (signature !== expectedSig) return null;
    return JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
  } catch (e) {
    return null;
  }
}

function hashPassword(password) {
  return crypto.createHash('sha256').update(password).digest('hex');
}

// Temporary in-memory register storage to link signUp auth with user profiles creation
const pendingPasswords = new Map();

// Auto patch schema on startup to ensure we have the fully normalized structure
// Fire-and-forget — a DB outage at startup must NOT crash the server
async function autoPatchSchema() {
  const client = await pool.connect();
  try {
    // Check if the new 'students' table exists
    const checkTable = await client.query(
      "SELECT 1 FROM information_schema.tables WHERE table_name = 'students'"
    );
    
    if (checkTable.rows.length === 0) {
      console.log('🔄 DB legacy structure detected. Automatically migrating to fully normalized schema...');
      
      // 1. Back up existing users
      let existingUsers = [];
      try {
        const { rows } = await client.query('SELECT email, password, full_name, role FROM users');
        existingUsers = rows;
        console.log(`👤 Backed up ${existingUsers.length} users to preserve.`);
      } catch (e) {
        console.log('ℹ️ No users table found to back up.');
      }

      if (existingUsers.length === 0) {
        existingUsers.push({
          email: 'admin@zamzam.edu',
          password: hashPassword('admin123'),
          full_name: 'System Administrator',
          role: 'admin'
        });
      }

      // 2. Read and apply database.sql
      const fs = require('fs');
      const path = require('path');
      const sqlPath = path.join(__dirname, '..', 'database.sql');
      if (fs.existsSync(sqlPath)) {
        const sql = fs.readFileSync(sqlPath, 'utf8');
        await client.query('BEGIN');
        await client.query(sql);
        
        // 3. Restore users
        for (const user of existingUsers) {
          await client.query(
            `INSERT INTO users (email, password, full_name, role) 
             VALUES ($1, $2, $3, $4) 
             ON CONFLICT (email) DO NOTHING`,
            [user.email, user.password, user.full_name, user.role]
          );
        }
        await client.query('COMMIT');
        console.log('✅ DB migrated to fully normalized schema successfully.');
      } else {
        console.warn('⚠️ database.sql not found at ' + sqlPath);
      }
    } else {
      console.log('✅ DB already on fully normalized schema.');
    }
  } catch (err) {
    console.warn('⚠️  DB schema patch skipped (DB may be offline):', err.message);
  } finally {
    client.release();
  }
}
// Do NOT await — let server start immediately
autoPatchSchema().catch(() => {});



// Simple mock builder mapping Supabase JS syntax to PG SQL
class MockQueryBuilder {
  constructor(table) {
    this.table = table;
    this.conditions = [];
    this.values = [];
    this.operation = 'select'; // select, insert, update, delete
    this.fields = '*';
    this.updateData = null;
    this.insertData = null;
    this.isSingle = false;
    this.orderByField = null;
    this.orderByAsc = true;
  }

  select(fields = '*') {
    if (this.operation === 'select') {
      this.fields = fields;
    }
    return this;
  }

  insert(data) {
    this.operation = 'insert';
    this.insertData = JSON.parse(JSON.stringify(data)); // Deep clone
    return this;
  }

  update(data) {
    this.operation = 'update';
    this.updateData = data;
    return this;
  }

  delete() {
    this.operation = 'delete';
    return this;
  }

  eq(field, val) {
    this.conditions.push({ field, val, op: '=' });
    return this;
  }

  neq(field, val) {
    this.conditions.push({ field, val, op: '!=' });
    return this;
  }

  single() {
    this.isSingle = true;
    return this;
  }

  order(field, { ascending = true } = {}) {
    this.orderByField = field;
    this.orderByAsc = ascending;
    return this;
  }

  async then(resolve, reject) {
    try {
      // Intercept legacy evaluations insert/update to write into normalized tables
      if (this.table === 'evaluations') {
        if (this.operation === 'insert' || this.operation === 'update') {
          const data = this.operation === 'insert' ? this.insertData : this.updateData;
          const rows = Array.isArray(data) ? data : [data];
          
          for (const row of rows) {
            let schoolId = null;
            if (row.school_name !== undefined) {
              if (row.school_name) {
                const resSchool = await pool.query(
                  `INSERT INTO schools (name) VALUES ($1) ON CONFLICT (name) DO UPDATE SET name = EXCLUDED.name RETURNING id`,
                  [row.school_name]
                );
                schoolId = resSchool.rows[0].id;
              }
              delete row.school_name;
            }

            let sourceId = null;
            if (row.heard_about_source !== undefined) {
              if (row.heard_about_source) {
                const resSource = await pool.query(
                  `INSERT INTO information_sources (name) VALUES ($1) ON CONFLICT (name) DO UPDATE SET name = EXCLUDED.name RETURNING id`,
                  [row.heard_about_source]
                );
                sourceId = resSource.rows[0].id;
                row.source_id = sourceId;
              }
              delete row.heard_about_source;
            }

            if (row.student_name !== undefined || row.phone_number !== undefined) {
              const name = row.student_name || 'Unknown Student';
              const phone = row.phone_number || 'N/A';
              const gradYear = row.graduation_year || null;

              const resStudent = await pool.query(
                `INSERT INTO students (name, phone_number, school_id, graduation_year)
                 VALUES ($1, $2, $3, $4)
                 ON CONFLICT (phone_number) 
                 DO UPDATE SET 
                   name = EXCLUDED.name, 
                   school_id = COALESCE(EXCLUDED.school_id, students.school_id), 
                   graduation_year = COALESCE(EXCLUDED.graduation_year, students.graduation_year)
                 RETURNING id`,
                [name, phone, schoolId, gradYear]
              );
              row.student_id = resStudent.rows[0].id;

              delete row.student_name;
              delete row.phone_number;
              delete row.graduation_year;
            }
          }
        }
      }

      let queryText = '';
      let values = [];
      let joins = '';
      let selectFields = [];

      if (this.operation === 'select') {
        if (this.table === 'departments') {
          if (this.fields.includes('faculties')) {
            selectFields.push('departments.*');
            selectFields.push("json_build_object('id', faculties.id, 'name', faculties.name) as faculties");
            joins += ' LEFT JOIN faculties ON departments.faculty_id = faculties.id';
          } else {
            selectFields.push('*');
          }
        } else if (this.table === 'evaluations') {
          selectFields.push('evaluations.*');
          selectFields.push('students.name AS student_name');
          selectFields.push('students.phone_number AS phone_number');
          selectFields.push('schools.name AS school_name');
          selectFields.push('students.graduation_year AS graduation_year');
          selectFields.push('information_sources.name AS heard_about_source');
          
          joins += ' LEFT JOIN students ON evaluations.student_id = students.id';
          joins += ' LEFT JOIN schools ON students.school_id = schools.id';
          joins += ' LEFT JOIN information_sources ON evaluations.source_id = information_sources.id';

          if (this.fields.includes('faculties')) {
            selectFields.push("json_build_object('id', faculties.id, 'name', faculties.name) as faculties");
            joins += ' LEFT JOIN faculties ON evaluations.faculty_id = faculties.id';
          }
          if (this.fields.includes('departments')) {
            selectFields.push("json_build_object('id', departments.id, 'name', departments.name) as departments");
            joins += ' LEFT JOIN departments ON evaluations.department_id = departments.id';
          }
        } else if (this.table === 'activity_logs') {
          selectFields.push('activity_logs.*');
          if (this.fields.includes('users')) {
            selectFields.push("json_build_object('id', users.id, 'full_name', users.full_name, 'email', users.email) as users");
            joins += ' LEFT JOIN users ON activity_logs.user_id = users.id';
          }
        } else {
          selectFields.push('*');
        }

        queryText = `SELECT ${selectFields.join(', ')} FROM ${this.table} ${joins}`;
        if (this.conditions.length > 0) {
          const conds = this.conditions.map((c, idx) => {
            values.push(c.val);
            let colName = `${this.table}."${c.field}"`;
            if (this.table === 'evaluations') {
              if (c.field === 'student_name') colName = 'students.name';
              else if (c.field === 'phone_number') colName = 'students.phone_number';
              else if (c.field === 'school_name') colName = 'schools.name';
              else if (c.field === 'graduation_year') colName = 'students.graduation_year';
              else if (c.field === 'heard_about_source') colName = 'information_sources.name';
            }
            return `${colName} ${c.op} $${idx + 1}`;
          });
          queryText += ` WHERE ` + conds.join(' AND ');
        }
        if (this.orderByField) {
          let orderCol = `${this.table}."${this.orderByField}"`;
          if (this.table === 'evaluations') {
            if (this.orderByField === 'student_name') orderCol = 'students.name';
            else if (this.orderByField === 'phone_number') orderCol = 'students.phone_number';
            else if (this.orderByField === 'school_name') orderCol = 'schools.name';
            else if (this.orderByField === 'graduation_year') orderCol = 'students.graduation_year';
            else if (this.orderByField === 'heard_about_source') orderCol = 'information_sources.name';
          }
          queryText += ` ORDER BY ${orderCol} ${this.orderByAsc ? 'ASC' : 'DESC'}`;
        }
      } else if (this.operation === 'insert') {
        const rows = Array.isArray(this.insertData) ? this.insertData : [this.insertData];
        
        // Intercept signup flow to write password into the db record
        if (this.table === 'users') {
          rows.forEach(row => {
            if (row.email && pendingPasswords.has(row.email)) {
              row.password = pendingPasswords.get(row.email);
              pendingPasswords.delete(row.email);
            }
          });
        }

        const keys = Object.keys(rows[0]);
        const cols = keys.map(k => `"${k}"`).join(', ');
        
        const valuePlaceholders = [];
        rows.forEach((row) => {
          const rowPlaceholders = [];
          keys.forEach(k => {
            values.push(row[k]);
            rowPlaceholders.push(`$${values.length}`);
          });
          valuePlaceholders.push(`(${rowPlaceholders.join(', ')})`);
        });

        queryText = `INSERT INTO ${this.table} (${cols}) VALUES ${valuePlaceholders.join(', ')} RETURNING *`;
      } else if (this.operation === 'update') {
        queryText = `UPDATE ${this.table} SET `;
        const sets = [];
        Object.keys(this.updateData).forEach(k => {
          values.push(this.updateData[k]);
          sets.push(`"${k}" = $${values.length}`);
        });
        queryText += sets.join(', ');

        if (this.conditions.length > 0) {
          const conds = this.conditions.map((c) => {
            values.push(c.val);
            return `"${c.field}" ${c.op} $${values.length}`;
          });
          queryText += ` WHERE ` + conds.join(' AND ');
        }
        queryText += ` RETURNING *`;
      } else if (this.operation === 'delete') {
        queryText = `DELETE FROM ${this.table}`;
        if (this.conditions.length > 0) {
          const conds = this.conditions.map((c) => {
            values.push(c.val);
            return `"${c.field}" ${c.op} $${values.length}`;
          });
          queryText += ` WHERE ` + conds.join(' AND ');
        }
        queryText += ` RETURNING *`;
      }

      const res = await pool.query(queryText, values);
      let data = res.rows;

      // Post-process evaluations table results to match expected flat format
      if (this.table === 'evaluations' && data.length > 0) {
        for (const row of data) {
          if (row.student_id) {
            const { rows: stRows } = await pool.query(
              `SELECT s.name AS student_name, s.phone_number, s.graduation_year, sch.name AS school_name 
               FROM students s 
               LEFT JOIN schools sch ON s.school_id = sch.id 
               WHERE s.id = $1`,
              [row.student_id]
            );
            if (stRows[0]) {
              row.student_name = stRows[0].student_name;
              row.phone_number = stRows[0].phone_number;
              row.graduation_year = stRows[0].graduation_year;
              row.school_name = stRows[0].school_name;
            }
          }
          if (row.source_id) {
            const { rows: srcRows } = await pool.query(
              `SELECT name FROM information_sources WHERE id = $1`,
              [row.source_id]
            );
            if (srcRows[0]) {
              row.heard_about_source = srcRows[0].name;
            }
          }
        }
      }

      if (this.operation === 'insert' && !Array.isArray(this.insertData)) {
        data = data[0];
      } else if (this.isSingle) {
        data = data[0] || null;
      }
      resolve({ data, error: null });
    } catch (e) {
      console.error(`[PG Mock Client] Error querying table ${this.table}:`, e.message);
      resolve({ data: null, error: e });
    }
  }
}

const mockSupabase = {
  // Database mock API
  from: (table) => new MockQueryBuilder(table),
  query: (sql, params) => pool.query(sql, params),
  
  // Auth mock API
  auth: {
    signUp: async ({ email, password }) => {
      try {
        const check = await pool.query('SELECT id FROM users WHERE email = $1', [email]);
        if (check.rows.length > 0) {
          return { data: null, error: new Error('User already exists') };
        }
        // Save the password to write it when the profile insert occurs
        pendingPasswords.set(email, hashPassword(password));
        const newId = crypto.randomUUID();
        return { data: { user: { id: newId, email } }, error: null };
      } catch (err) {
        return { data: null, error: err };
      }
    },
    
    signInWithPassword: async ({ email, password }) => {
      try {
        const hp = hashPassword(password);
        const res = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
        if (res.rows.length === 0) {
          return { data: null, error: new Error('Invalid login credentials') };
        }
        const user = res.rows[0];
        if (user.password !== hp) {
          return { data: null, error: new Error('Invalid login credentials') };
        }
        const token = signJWT({ id: user.id, email: user.email });
        return {
          data: {
            user: { id: user.id, email: user.email, full_name: user.full_name, role: user.role, is_deleted: user.is_deleted },
            session: { access_token: token }
          },
          error: null
        };
      } catch (err) {
        return { data: null, error: err };
      }
    },

    getUser: async (token) => {
      const payload = verifyJWT(token);
      if (!payload) {
        return { data: { user: null }, error: new Error('Invalid token') };
      }
      return { data: { user: { id: payload.id, email: payload.email } }, error: null };
    },

    admin: {
      deleteUser: async (id) => {
        try {
          await pool.query('DELETE FROM users WHERE id = $1', [id]);
          return { error: null };
        } catch (err) {
          return { error: err };
        }
      }
    }
  }
};

mockSupabase.pool = pool;
module.exports = mockSupabase;
