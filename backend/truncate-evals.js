const supabase = require('./config/supabase');

async function run() {
  try {
    console.log("Truncating evaluations table...");
    await supabase.query("TRUNCATE TABLE evaluations CASCADE;");
    
    console.log("Truncating activity_logs table...");
    await supabase.query("TRUNCATE TABLE activity_logs CASCADE;");
    
    console.log("🎉 Successfully cleared all evaluations and activity logs.");
    process.exit(0);
  } catch (err) {
    console.error("❌ Error truncating database tables:", err);
    process.exit(1);
  }
}

run();
