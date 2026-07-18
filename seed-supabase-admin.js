/**
 * seed-supabase-admin.js
 * 
 * Creates the admin user in Supabase Auth (auth.users) AND inserts
 * a matching profile row into the public.users table.
 * 
 * Run with: node seed-supabase-admin.js
 */

const path = require('path');
require(path.join(__dirname, 'backend', 'node_modules', 'dotenv')).config({ 
  path: path.join(__dirname, 'backend', '.env') 
});

const { createClient } = require(path.join(__dirname, 'backend', 'node_modules', '@supabase/supabase-js'));

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_KEY = process.env.SUPABASE_KEY; // Must be SERVICE_ROLE key

if (!SUPABASE_URL || !SUPABASE_KEY) {
  console.error('❌ Missing SUPABASE_URL or SUPABASE_KEY in backend/.env');
  process.exit(1);
}

// Use the service-role key to bypass RLS and access admin API
const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false }
});

const ADMIN_EMAIL    = 'admin@zamzam.edu';
const ADMIN_PASSWORD = 'admin123Password';
const ADMIN_NAME     = 'System Administrator';

async function run() {
  console.log('🔧 Zamzam University — Admin Seeder');
  console.log('=====================================\n');

  // Step 1: Try to create the user in Supabase Auth using the admin API
  console.log(`Creating Supabase Auth user: ${ADMIN_EMAIL}...`);

  const { data: createData, error: createError } = await supabase.auth.admin.createUser({
    email: ADMIN_EMAIL,
    password: ADMIN_PASSWORD,
    email_confirm: true,  // skip email confirmation
  });

  let userId;

  if (createError) {
    if (createError.message && createError.message.toLowerCase().includes('already been registered')) {
      // User already exists in Supabase Auth — look up their ID
      console.log('⚠️  Auth user already exists. Looking up existing user...');
      const { data: listData, error: listError } = await supabase.auth.admin.listUsers();
      if (listError) {
        console.error('❌ Failed to list auth users:', listError.message);
        process.exit(1);
      }
      const existing = listData.users.find(u => u.email === ADMIN_EMAIL);
      if (!existing) {
        console.error('❌ Could not find existing user in auth.users');
        process.exit(1);
      }
      userId = existing.id;
      console.log(`✅ Found existing auth user: ${userId}`);

      // Update password to ensure it matches
      const { error: updateError } = await supabase.auth.admin.updateUserById(userId, {
        password: ADMIN_PASSWORD,
        email_confirm: true,
      });
      if (updateError) {
        console.error('⚠️  Could not update password:', updateError.message);
      } else {
        console.log('✅ Password updated.');
      }
    } else {
      console.error('❌ Failed to create auth user:', createError.message);
      process.exit(1);
    }
  } else {
    userId = createData.user.id;
    console.log(`✅ Auth user created: ${userId}`);
  }

  // Step 2: Upsert the profile row in public.users
  console.log(`\nUpserting profile in public.users table...`);
  const { error: upsertError } = await supabase
    .from('users')
    .upsert(
      [{ id: userId, email: ADMIN_EMAIL, full_name: ADMIN_NAME, role: 'admin', is_deleted: false }],
      { onConflict: 'id' }
    );

  if (upsertError) {
    // Try inserting without the id in case the table has a different PK setup
    console.log('⚠️  Upsert by id failed, trying by email...');
    const { error: upsertByEmailError } = await supabase
      .from('users')
      .upsert(
        [{ id: userId, email: ADMIN_EMAIL, full_name: ADMIN_NAME, role: 'admin', is_deleted: false }],
        { onConflict: 'email' }
      );
    if (upsertByEmailError) {
      console.error('❌ Failed to upsert profile:', upsertByEmailError.message);
      process.exit(1);
    }
  }

  console.log('✅ Profile row upserted in public.users.\n');

  console.log('========================================');
  console.log('🎉 Admin Seeding Completed!');
  console.log(`📧 Email:    ${ADMIN_EMAIL}`);
  console.log(`🔑 Password: ${ADMIN_PASSWORD}`);
  console.log('========================================\n');
  console.log('You can now log in at http://localhost:3000/login');
}

run().catch(err => {
  console.error('❌ Unexpected error:', err.message);
  process.exit(1);
});
