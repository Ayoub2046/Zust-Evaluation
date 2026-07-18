const path = require('path');
const fs = require('fs');

const backendPath = path.join(__dirname, 'backend');
const xlsxPath = path.join(backendPath, 'node_modules', 'xlsx');

if (!fs.existsSync(xlsxPath)) {
  console.error('Error: "xlsx" module is not installed. Please run "npm install" inside backend/ first.');
  process.exit(1);
}

const xlsx = require(xlsxPath);
const excelFile = path.join(__dirname, 'Data Analysis - Student Perception Evaluation Form 2026- COPY.xlsx');

if (!fs.existsSync(excelFile)) {
  console.error(`Error: File not found at ${excelFile}`);
  process.exit(1);
}

try {
  const workbook = xlsx.readFile(excelFile);
  console.log('🎉 Excel file read successfully!');
  console.log('Sheets found:', workbook.SheetNames);
  
  for (const sheetName of workbook.SheetNames) {
    const sheet = workbook.Sheets[sheetName];
    const rawRows = xlsx.utils.sheet_to_json(sheet);
    console.log(`\n📄 Sheet: "${sheetName}" | Total Rows: ${rawRows.length}`);
    if (rawRows.length > 0) {
      console.log('First row headers:', Object.keys(rawRows[0]));
      console.log('Sample Data (Row 1):', rawRows[0]);
    } else {
      console.log('Sheet is empty.');
    }
  }
} catch (err) {
  console.error('❌ Error reading Excel file:', err.message);
}
