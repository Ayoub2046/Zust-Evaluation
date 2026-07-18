const path = require('path');
const fs = require('fs');

const backendPath = path.join(__dirname, 'backend');
const xlsx = require(path.join(backendPath, 'node_modules', 'xlsx'));

const excelFile = path.join(__dirname, 'Data Analysis - Student Perception Evaluation Form 2026- COPY.xlsx');
if (!fs.existsSync(excelFile)) {
  console.error('File not found:', excelFile);
  process.exit(1);
}

const workbook = xlsx.readFile(excelFile);

const targetNames = ['Abdirahmaan Ali Ibraahim', 'Abdirazaaq Mohamed Hassan', 'Ibraahim Adam Iiman'];

console.log('Searching for students in Excel sheets...');
for (const sheetName of workbook.SheetNames) {
  const sheet = workbook.Sheets[sheetName];
  const rawRows = xlsx.utils.sheet_to_json(sheet, { header: 1 });
  
  for (let r = 0; r < rawRows.length; r++) {
    const row = rawRows[r];
    if (!row) continue;
    for (const cell of row) {
      if (!cell) continue;
      const cellStr = String(cell).toLowerCase().trim();
      for (const target of targetNames) {
        if (cellStr.includes(target.toLowerCase())) {
          console.log(`Found "${target}" on Sheet "${sheetName}", Row ${r}:`, row);
        }
      }
    }
  }
}
