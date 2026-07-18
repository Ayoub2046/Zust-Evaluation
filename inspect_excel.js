const xlsx = require('xlsx');
const wb = xlsx.readFile('Data Analysis - Student Perception Evaluation Form 2026- COPY.xlsx', { cellDates: true });
console.log('=== Sheet Names ===');
wb.SheetNames.forEach((name, i) => { 
  const ws = wb.Sheets[name];
  const rows = xlsx.utils.sheet_to_json(ws, { defval: null, header: 1 });
  const headerRow = rows.find(r => r && r.some(c => c));
  console.log(i + ': "' + name + '" - first row: ' + JSON.stringify(headerRow));
  // Show first 2 data rows
  const dataRows = rows.filter(r => r && r.some(c => c)).slice(1, 3);
  dataRows.forEach((r, ri) => console.log('   data' + ri + ': ' + JSON.stringify(r)));
});
