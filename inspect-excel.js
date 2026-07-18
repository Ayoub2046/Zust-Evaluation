const xlsx = require('./backend/node_modules/xlsx');
const fs = require('fs');
const path = require('path');

const filePath = path.join(__dirname, 'Data Analysis - Student Perception Evaluation Form - COPY.xlsx');
// Try other possible filenames if this one doesn't exist
const alternatePath = path.join(__dirname, 'Data Analysis - Student Perception Evaluation Form 2026- COPY.xlsx');

const finalPath = fs.existsSync(alternatePath) ? alternatePath : filePath;

const logFile = path.join(__dirname, 'excel-analysis.log');

function log(msg) {
  const line = `${msg}\n`;
  console.log(msg);
  fs.appendFileSync(logFile, line);
}

try {
  fs.writeFileSync(logFile, '');
  log(`Analyzing Excel file at: ${finalPath}`);
  
  if (!fs.existsSync(finalPath)) {
    log(`❌ Error: File not found!`);
    process.exit(1);
  }
  
  const workbook = xlsx.readFile(finalPath);
  log(`Workbook loaded successfully. Sheets: ${JSON.stringify(workbook.SheetNames)}`);
  
  // Look at column headers and empty cells in the "School" column
  for (const sheetName of workbook.SheetNames) {
    const sheet = workbook.Sheets[sheetName];
    // Convert to JSON with header: 1 (array of arrays) to inspect raw rows
    const rows = xlsx.utils.sheet_to_json(sheet, { header: 1, defval: null });
    log(`\nSheet "${sheetName}" has ${rows.length} rows.`);
    
    if (rows.length === 0) continue;
    
    // Find header row (usually row 0 or 1)
    const keywords = ['student', 'name', 'phone', 'school', 'faculty', 'department', 'shift', 'source'];
    let headerIdx = 0;
    for (let i = 0; i < Math.min(rows.length, 5); i++) {
      const text = rows[i].filter(c => c !== null).map(c => String(c).toLowerCase()).join(' ');
      let matches = 0;
      for (const kw of keywords) { if (text.includes(kw)) matches++; }
      if (matches >= 3) {
        headerIdx = i;
        break;
      }
    }
    
    const headers = rows[headerIdx];
    log(`Header row index: ${headerIdx}`);
    log(`Headers: ${JSON.stringify(headers)}`);
    
    // Find School column index
    const schoolColIdx = headers.findIndex(h => h && String(h).toLowerCase().includes('school'));
    log(`School column index: ${schoolColIdx}`);
    
    if (schoolColIdx === -1) {
      log(`❌ Could not find School column in sheet "${sheetName}"`);
      continue;
    }
    
    let emptySchoolCount = 0;
    let schoolValues = {};
    
    for (let i = headerIdx + 1; i < rows.length; i++) {
      const row = rows[i];
      if (!row || !Array.isArray(row)) continue;
      const schoolVal = row[schoolColIdx];
      if (schoolVal === null || String(schoolVal).trim() === '') {
        emptySchoolCount++;
      } else {
        const val = String(schoolVal).trim();
        schoolValues[val] = (schoolValues[val] || 0) + 1;
      }
    }
    
    log(`Total rows with empty/null school value: ${emptySchoolCount}`);
    log(`Distinct school values found: ${JSON.stringify(schoolValues, null, 2)}`);
  }
  
} catch (err) {
  log(`❌ Error: ${err.message}`);
}
