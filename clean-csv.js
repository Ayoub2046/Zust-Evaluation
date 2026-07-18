const path = require('path');
const fs = require('fs');
const xlsx = require(path.join(__dirname, 'backend', 'node_modules', 'xlsx'));

const excelFile = path.join(__dirname, 'Data Analysis - Student Peception Evaluation Form (1).xlsx');
const workbook = xlsx.readFile(excelFile);

// ===== APP-COMPATIBLE NORMALIZATION =====
// Match the app's import.js FACULTY_MAP
const facultyMap = {
  "faculty of health science": "Faculty of Health Sciences",
  "faculty of health sciences": "Faculty of Health Sciences",
  "faculty oF health sciences": "Faculty of Health Sciences",
  "faculty of healty science": "Faculty of Health Sciences",
  "faculty health science": "Faculty of Health Sciences",
  "faculty of helth science": "Faculty of Health Sciences",
  "faculty of  health sciences": "Faculty of Health Sciences",
  "faculty of health sicence": "Faculty of Health Sciences",
  "faculty of health Science": "Faculty of Health Sciences",
  "faculty of health siences": "Faculty of Health Sciences",
  "faculty of hiith science": "Faculty of Health Sciences",
  "faculty oh health sciences": "Faculty of Health Sciences",
  "facultry of health sciences": "Faculty of Health Sciences",
  "faculty oh health science": "Faculty of Health Sciences",
  "faculty of  health science": "Faculty of Health Sciences",
  "faculty of health": "Faculty of Health Sciences",
  "faculty oh health science ": "Faculty of Health Sciences",
  "faculty of health sciences ": "Faculty of Health Sciences",
  "faculty of health science ": "Faculty of Health Sciences",
  "faculty oh health science ": "Faculty of Health Sciences",
  "faculty of health science  ": "Faculty of Health Sciences",
  "health science": "Faculty of Health Sciences",

  "faculty of cumputer and information science": "Faculty of Computing & Technology",
  "faculty of computer and information science": "Faculty of Computing & Technology",
  "faculty of computer information science": "Faculty of Computing & Technology",
  "faculty of  comuter and information science": "Faculty of Computing & Technology",
  "facult of compuret and information siciense": "Faculty of Computing & Technology",
  "faculty of computer and information": "Faculty of Computing & Technology",
  "faculty of computer and invomation": "Faculty of Computing & Technology",
  "faculty of computer and infomation": "Faculty of Computing & Technology",
  "faculty of computer and information ": "Faculty of Computing & Technology",
  "faculty of coputar information and management science": "Faculty of Computing & Technology",
  "faculty of coputar information  and management science": "Faculty of Computing & Technology",
  "faculty of computar and management science": "Faculty of Computing & Technology",
  "faculty of computer and information sciences": "Faculty of Computing & Technology",
  "faculty oF computer and invomation": "Faculty of Computing & Technology",
  "faculty of computer and  information": "Faculty of Computing & Technology",
  "faculty of computer science": "Faculty of Computing & Technology",
  "faculty of cumputer and information sciences": "Faculty of Computing & Technology",
  "faculty of cumputer and information sicience": "Faculty of Computing & Technology",
  "facult of cumputer and information science": "Faculty of Computing & Technology",
  "faculty of cumputer and  information science": "Faculty of Computing & Technology",
  "faculty of cumputer science and information technology": "Faculty of Computing & Technology",
  "faculty of comuter and information science": "Faculty of Computing & Technology",
  "faculty of cumputer and nformation science": "Faculty of Computing & Technology",
  "faculty of computer and informatino science": "Faculty of Computing & Technology",
  "faculty Of computer and information science": "Faculty of Computing & Technology",
  "facuty of computer and information science": "Faculty of Computing & Technology",
  "faculty of cumputer and information sciense": "Faculty of Computing & Technology",
  "faculty of  comuter and information scienc": "Faculty of Computing & Technology",
  "faculty of  computer and information ": "Faculty of Computing & Technology",
  "faculty of computer and inforamtion": "Faculty of Computing & Technology",
  "faculty of information technology": "Faculty of Computing & Technology",
  "faculty of cumputer  science": "Faculty of Computing & Technology",
  "ICT ": "Faculty of Computing & Technology",
  "faculty  of computer and information science ": "Faculty of Computing & Technology",
  "faculty of cumputer and information science  ": "Faculty of Computing & Technology",
  "faculty of cumputer and information science ": "Faculty of Computing & Technology",
  "faculty of cumputer is science": "Faculty of Computing & Technology",
  "faculty of  comuter  and information science ": "Faculty of Computing & Technology",
  "faculty oF computer and invomation ": "Faculty of Computing & Technology",
  "faculty of computer and invomation  ": "Faculty of Computing & Technology",
  "faculty of computer and invomation science": "Faculty of Computing & Technology",
  "faculty  of computer and information science": "Faculty of Computing & Technology",
  "faculty of computing and technology": "Faculty of Computing & Technology",
  "computing and technology": "Faculty of Computing & Technology",
  "faculty of computer technology": "Faculty of Computing & Technology",

  "faculty of business and management science": "Faculty of Business & Administration",
  "faculty of business and management sciences": "Faculty of Business & Administration",
  "faculty of business and managemant sciences": "Faculty of Business & Administration",
  "faculty of business and managment science": "Faculty of Business & Administration",
  "faculty of business management science": "Faculty of Business & Administration",
  "faculty of business and management sicience": "Faculty of Business & Administration",
  "faculty of bussiness and management science": "Faculty of Business & Administration",
  "faculty of business and management scienc": "Faculty of Business & Administration",
  "faculty of business and managment sciences": "Faculty of Business & Administration",
  "faculty OF business and management  science": "Faculty of Business & Administration",
  "faculty of business and managementm science": "Faculty of Business & Administration",
  "faculty of business  and management science": "Faculty of Business & Administration",
  "faculty of business and managgment science": "Faculty of Business & Administration",
  "faculty of business  managment": "Faculty of Business & Administration",
  "faculty of business and managment  science": "Faculty of Business & Administration",
  "faculty of business and  managment science": "Faculty of Business & Administration",
  "faculty of business and mangment science": "Faculty of Business & Administration",
  "faculty of business mangment science": "Faculty of Business & Administration",
  "faculty of business and manegement": "Faculty of Business & Administration",
  "faculty of business and managements": "Faculty of Business & Administration",
  "faculty OF business and management": "Faculty of Business & Administration",
  "faculty of business and managment": "Faculty of Business & Administration",
  "faculty of business and managments": "Faculty of Business & Administration",
  "faculty of business administartion": "Faculty of Business & Administration",
  "faculty of business administration": "Faculty of Business & Administration",
  "faculty of business and manangement": "Faculty of Business & Administration",
  "faculty of business management": "Faculty of Business & Administration",
  "faculty of business and management ": "Faculty of Business & Administration",
  "faculty of business and management": "Faculty of Business & Administration",
  "faculty of business ": "Faculty of Business & Administration",
  "Faculty of business and Managment Science": "Faculty of Business & Administration",
  "Faculty of business and Management Science": "Faculty of Business & Administration",
  "faculty of business and managemant": "Faculty of Business & Administration",
  "faculty of business and management sciences ": "Faculty of Business & Administration",
  "faculty of business and managment sciences ": "Faculty of Business & Administration",
  "faculty OF business and management science ": "Faculty of Business & Administration",
  "faculty of business and managemant sciences ": "Faculty of Business & Administration",
  "faculty of business and managemant Science": "Faculty of Business & Administration",
  "faculty of business and administration": "Faculty of Business & Administration",
  "faculty of business and administration science": "Faculty of Business & Administration",
  "business administration": "Faculty of Business & Administration",

  "faculty of agricultural science": "Faculty of Agricultural Sciences",
  "faculty of agricultural sciences": "Faculty of Agricultural Sciences",
  "faculty of agriculture": "Faculty of Agricultural Sciences",
  "faculty of agricultural": "Faculty of Agricultural Sciences",
  "faculty of agriculture science": "Faculty of Agricultural Sciences",
  "faculty of agricultural  science": "Faculty of Agricultural Sciences",
  "faculty of agrigultural sciences": "Faculty of Agricultural Sciences",
  "faculty of agricutrul sciences": "Faculty of Agricultural Sciences",
  "faculty of agriculture sciences": "Faculty of Agricultural Sciences",
  "faculty OF agriculture sciences": "Faculty of Agricultural Sciences",
  "facculty of agriculture": "Faculty of Agricultural Sciences",
  "facalty of agriculture science": "Faculty of Agricultural Sciences",
  "faculth of agriculture": "Faculty of Agricultural Sciences",
  "facuty of agriculture": "Faculty of Agricultural Sciences",
  "faculty of agricaltural": "Faculty of Agricultural Sciences",
  "faculty of agreculture": "Faculty of Agricultural Sciences",
  "faculty of  agriculture ": "Faculty of Agricultural Sciences",
  "faculty of agricultural ": "Faculty of Agricultural Sciences",
  "faculty of agricultural sciences ": "Faculty of Agricultural Sciences",
  "faculty of agricultural science ": "Faculty of Agricultural Sciences",
  "faculty of agriculture ": "Faculty of Agricultural Sciences",
  "faculty of agricutrul sciences ": "Faculty of Agricultural Sciences",
  "agriculture": "Faculty of Agricultural Sciences",

  "faculty of engineering": "Faculty of Engineering",
  "faculty of enginering": "Faculty of Engineering",
  "facult of enginering": "Faculty of Engineering",
  "faculty of engine": "Faculty of Engineering",
  "faculty of engineeri": "Faculty of Engineering",
  "engineering": "Faculty of Engineering",
  "faculty of enginering ": "Faculty of Engineering",
  "faculty of engineering ": "Faculty of Engineering",
  "faculty of enginering  ": "Faculty of Engineering",
  "faculty of engine ": "Faculty of Engineering",

  "others": "Other",
  "othar faculty": "Other"
};

// ===== DEPARTMENT NORMALIZATION =====
const deptMap = {
  "medical laboratory": "Medical Laboratory",
  "medical labratory": "Medical Laboratory",
  "medical labrotory": "Medical Laboratory",
  "medical laboratore": "Medical Laboratory",
  "medical labaratory": "Medical Laboratory",
  "medical laoratory": "Medical Laboratory",
  "medical labotaory": "Medical Laboratory",
  "medical lab": "Medical Laboratory",
  "midical laboratory": "Medical Laboratory",
  "midical  laboratory": "Medical Laboratory",
  "medical laborotory": "Medical Laboratory",
  "medical laboretory": "Medical Laboratory",
  "medical labarotary": "Medical Laboratory",
  "medical labarotory": "Medical Laboratory",
  "department of medical laboratory": "Medical Laboratory",

  "midwifery": "Midwifery",
  "midwife": "Midwifery",
  "midwfery": "Midwifery",
  "midwefery": "Midwifery",
  "midiwifery": "Midwifery",
  "midiwifry": "Midwifery",
  "midwefery ": "Midwifery",
  "midwifery ": "Midwifery",
  "department of midwifery": "Midwifery",
  "department of midwifery ": "Midwifery",
  "department of  midwifery": "Midwifery",

  "nutrition": "Nutrition",
  "nutiriton": "Nutrition",
  "nutration": "Nutrition",
  "nutrion": "Nutrition",
  "nutretion": "Nutrition",
  "department of nutrition": "Nutrition",
  "department of nutration": "Nutrition",

  "nursing": "Nursing",
  "nurscing": "Nursing",
  "nursering": "Nursing",
  "noursing": "Nursing",
  "nursin": "Nursing",
  "nursin ": "Nursing",
  "narsing": "Nursing",
  "nursing ": "Nursing",
  "department of nursing": "Nursing",

  "information technology": "Information Technology",
  "information teachnology": "Information Technology",
  "information technolegy": "Information Technology",
  "information techonology": "Information Technology",
  "informashion technology": "Information Technology",
  "informatino technology": "Information Technology",
  "ict": "Information Technology",
  "information Technology": "Information Technology",
  "information technolgy": "Information Technology",
  "department of information technology": "Information Technology",

  "public administration": "Public Administration",
  "pablic administration": "Public Administration",
  "public administraion": "Public Administration",
  "public adminstration": "Public Administration",
  "public administratiom": "Public Administration",
  "public adminastaration": "Public Administration",
  "public administratio": "Public Administration",
  "public administrartion": "Public Administration",
  "pulic administration": "Public Administration",
  "department of public administration": "Public Administration",

  "public health": "Public Health",
  "public helth": "Public Health",
  "public healty": "Public Health",
  "public Health": "Public Health",
  "public health ": "Public Health",
  "dpertment of public health": "Public Health",
  "fuculty helth": "Faculty of Health Sciences",
  "faculty helth": "Faculty of Health Sciences",
  "othar": "Other",

  "business administration": "Business Administration",
  "bussiness administration": "Business Administration",
  "businesss administration": "Business Administration",
  "business administraion": "Business Administration",
  "business administrarion": "Business Administration",
  "business administaration": "Business Administration",
  "department of business administration": "Business Administration",

  "agriculture": "Agriculture",
  "agricultural": "Agriculture",
  "agricultur": "Agriculture",
  "department of agriculture": "Agriculture",

  "computer science": "Computer Science",
  "computer sience": "Computer Science",
  "software engineering": "Software Engineering",
  "software engineer": "Software Engineering",
  "networking": "Networking",
  "cypersecurity": "Cybersecurity",
  "cybersecurity": "Cybersecurity",
  "it": "Information Technology",
  "informationtech": "Information Technology",

  "engineering": "Engineering",
  "sevil enginering": "Civil Engineering",
  "civil engineerig": "Civil Engineering",
  "civil engineering": "Civil Engineering",
  "civil enginering": "Civil Engineering",
  "civic engineriing": "Civil Engineering",

  "medicine": "Medicine",
  "medical sergery": "Medicine",
  "medicience": "Medicine",
  "midicine and surgery": "Medicine",
  "medical surgery": "Medicine"
};

// ===== PROCESS ALL SHEETS =====
const allRows = [];
const facultySet = new Set();
const deptSet = new Set();

for (const sheetName of workbook.SheetNames) {
  const sheet = workbook.Sheets[sheetName];
  const rawRows = xlsx.utils.sheet_to_json(sheet, { header: 1 });
  if (rawRows.length < 2) continue;

  let headerRow = -1;
  let colId, colName, colPhone, colSchool, colGrad, colVisit, colWant, colFaculty, colProgram, colShift, colInfo;

  for (let r = 0; r < Math.min(rawRows.length, 5); r++) {
    const row = rawRows[r];
    if (!row) continue;
    for (let c = 0; c < (row.length || 0); c++) {
      const val = String(row[c] || '').trim().toLowerCase();
      if (val === 'student id') { headerRow = r; colId = c; }
      if (val === 'student name') { headerRow = r; colName = c; }
      if (val === 'phone number') { headerRow = r; colPhone = c; }
      if (val === 'school name') { headerRow = r; colSchool = c; }
      if (val === 'graduation year') { headerRow = r; colGrad = c; }
      if (val === 'visit date') { headerRow = r; colVisit = c; }
      if (val === 'want study') { headerRow = r; colWant = c; }
      if (val === 'interested faculty') { headerRow = r; colFaculty = c; }
      if (val === 'interested shift') { headerRow = r; colShift = c; }
      if (val === 'info_source') { headerRow = r; colInfo = c; }
    }
  }

  // Find col11: the program/department column after Interested Faculty
  if (headerRow >= 0) {
    const hRow = rawRows[headerRow];
    if (hRow) {
      for (let c = 0; c < hRow.length; c++) {
        const val = String(hRow[c] || '').trim().toLowerCase();
        if ((val.startsWith('faculty of ') || val.startsWith('faculty  of ')) && val !== 'interested faculty') {
          colProgram = c;
        }
      }
    }
  }

  if (headerRow === -1) continue;

  for (let r = headerRow + 1; r < rawRows.length; r++) {
    const row = rawRows[r];
    if (!row || row.length === 0) continue;
    const sid = colId !== undefined && row[colId] !== undefined ? String(row[colId]).trim() : '';
    const name = colName !== undefined && row[colName] !== undefined ? String(row[colName]).trim() : '';
    if (!sid && !name) continue;

    const rawFaculty = colFaculty !== undefined && row[colFaculty] !== undefined ? String(row[colFaculty]).trim() : '';
    const rawProgram = colProgram !== undefined && row[colProgram] !== undefined ? String(row[colProgram]).trim() : '';

    // Normalize
    const fKey = rawFaculty.toLowerCase().replace(/\s+/g, ' ');
    const facultyNorm = facultyMap[fKey] || rawFaculty;
    const finalFaculty = facultyNorm || '(Not Specified)';
    facultySet.add(finalFaculty);

    let programNorm = '';
    const pKey = rawProgram.toLowerCase().replace(/\s+/g, ' ').trim();
    const isDept = rawProgram && pKey && pKey !== fKey && 
      !pKey.startsWith('faculty') && !pKey.startsWith('facculty') && 
      !pKey.startsWith('facult') && !pKey.startsWith('facalty') &&
      !pKey.startsWith('faculth') && !pKey.startsWith('facuty') &&
      !pKey.startsWith('facultry');

    if (isDept) {
      programNorm = deptMap[pKey] || rawProgram;
    }

    // If program matches faculty name, ignore it (not a real program)
    if (programNorm && programNorm.toLowerCase() === finalFaculty.toLowerCase()) {
      programNorm = '';
    }

    deptSet.add(programNorm || '(none)');

    // Normalize shift to app format (full_time / part_time)
    let rawShift = colShift !== undefined && row[colShift] !== undefined ? String(row[colShift]).trim() : '';
    const shiftLower = rawShift.toLowerCase();
    const shiftNorm = (shiftLower.includes('full') || shiftLower.startsWith('f')) ? 'full_time' : 'part_time';

    // Normalize wants_to_study to app boolean
    let rawWant = colWant !== undefined && row[colWant] !== undefined ? String(row[colWant]).trim() : '';
    const wantLower = rawWant.toLowerCase();
    const wantNorm = (wantLower === 'no' || wantLower === 'n' || wantLower === 'maya') ? 'false' : 'true';

    // Normalize source via app's SOURCE_MAP logic
    let rawSource = colInfo !== undefined && row[colInfo] !== undefined ? String(row[colInfo]).trim() : '';
    const srcKey = rawSource.toLowerCase().replace(/\s+/g, ' ');
    const srcMap = {
      'school visit program': 'School Visit Program',
      'school visit programe': 'School Visit Program',
      'shool visit program': 'School Visit Program',
      'school vist program': 'School Visit Program',
      'school visits program': 'School Visit Program',
      'school visit': 'School Visit Program',
      'school visti program': 'School Visit Program',
      'school visit Prog': 'School Visit Program',
      'school visit porogram': 'School Visit Program',
      'school visig program': 'School Visit Program',
      'school visitprogram': 'School Visit Program',
      'school isit program': 'School Visit Program',
      'schoo visit program': 'School Visit Program',
      'shool visit programme': 'School Visit Program',
      'visit program': 'School Visit Program',
      'school': 'School Visit Program',
      'friends/relatives': 'Friends/Relatives',
      'friends / relatives': 'Friends/Relatives',
      'friends/relative': 'Friends/Relatives',
      'friend/relative': 'Friends/Relatives',
      'friend/relatives': 'Friends/Relatives',
      'frinende/relatives': 'Friends/Relatives',
      'frieds/relatives': 'Friends/Relatives',
      'friends relatives': 'Friends/Relatives',
      'frindes/relatives': 'Friends/Relatives',
      'friends/relativs': 'Friends/Relatives',
      'friends/reletives': 'Friends/Relatives',
      'friends/reletive': 'Friends/Relatives',
      'frindes/realatives': 'Friends/Relatives',
      'frends/relatives': 'Friends/Relatives',
      'frinds/relatives': 'Friends/Relatives',
      'friends': 'Friends/Relatives',
      'friends /relatives': 'Friends/Relatives',
      'friends/relation': 'Friends/Relatives',
      'friendes/relatives': 'Friends/Relatives',
      'freinds/relatives': 'Friends/Relatives',
      'social media': 'Social Media',
      'social': 'Social Media',
      'facebook': 'Social Media',
      'whatsapp': 'Social Media',
      'advertisement': 'Advertisement',
      'advertising': 'Advertisement',
      'advertizement': 'Advertisement',
      'advertisment': 'Advertisement',
      'advert': 'Advertisement',
      'ad': 'Advertisement',
      'other': 'Other',
      'others': 'Other',
      'othes': 'Other',
      'oher': 'Other'
    };
    const sourceNorm = srcMap[srcKey] || (rawSource ? 'Other' : '');

    // Convert Excel serial date to YYYY-MM-DD
    let visitDate = colVisit !== undefined && row[colVisit] !== undefined ? String(row[colVisit]).trim() : '';
    const visitNum = Number(visitDate);
    if (!isNaN(visitNum) && visitNum > 40000 && visitNum < 60000) {
      const d = new Date((visitNum - 25569) * 86400 * 1000);
      visitDate = d.toISOString().split('T')[0];
    } else if (visitDate) {
      // Try parsing date string like "19/52026" - split parts
      const parts = visitDate.split(/[\/\-]/);
      if (parts.length === 3) {
        let [a, b, c] = parts.map(p => parseInt(p.trim()));
        if (isNaN(a) || isNaN(b) || isNaN(c)) { /* skip */ }
        else {
          if (c < 100) c += 2000;
          let month, day;
          if (a > 12 && b <= 12) { day = a; month = b; } else { month = a; day = b; }
          if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
            visitDate = `${c}-${String(month).padStart(2,'0')}-${String(day).padStart(2,'0')}`;
          }
        }
      }
    }

    allRows.push({
      studentName: name,
      phoneNumber: colPhone !== undefined && row[colPhone] !== undefined ? String(row[colPhone]).trim() : '',
      schoolName: colSchool !== undefined && row[colSchool] !== undefined ? String(row[colSchool]).trim() : '',
      graduationYear: colGrad !== undefined && row[colGrad] !== undefined ? String(row[colGrad]).trim() : '',
      dateOfVisit: visitDate,
      wantsToStudy: wantNorm,
      interestedFaculty: finalFaculty,
      department: programNorm,
      studyShift: shiftNorm,
      heardAboutSource: sourceNorm
    });
  }
}

// Remove duplicates
const seen = new Set();
const deduped = [];
let dupCount = 0;
for (const row of allRows) {
  const key = `${row.studentName.toLowerCase().trim()}|${row.phoneNumber}`;
  if (!key || key === '|') continue;
  if (seen.has(key)) { dupCount++; continue; }
  seen.add(key);
  deduped.push(row);
}

// Save CSV with app-compatible headers
// Headers must match import.js COL_PATTERNS (shift → 'shift', source → 'source', 'info source')
const csvHeaders = ['student_name','phone_number','school_name','graduation_year','date_of_visit','wants_to_study','interested_faculty','department','shift','source'];
const lines = [csvHeaders.join(',')];
for (const row of deduped) {
  const vals = [row.studentName, row.phoneNumber, row.schoolName, row.graduationYear, row.dateOfVisit, row.wantsToStudy, row.interestedFaculty, row.department, row.studyShift, row.heardAboutSource];
  const escaped = vals.map(v => `"${(v || '').replace(/"/g, '""')}"`);
  lines.push(escaped.join(','));
}
const finalCsvPath = path.join(__dirname, 'combined_final.csv');
fs.writeFileSync(finalCsvPath, '\uFEFF' + lines.join('\r\n'), 'utf8');

// Print analysis summary
const facultyTotals = {};
const deptTotals = {};
const crossTab = {};

for (const row of deduped) {
  if (row.interestedFaculty) {
    if (!facultyTotals[row.interestedFaculty]) facultyTotals[row.interestedFaculty] = 0;
    facultyTotals[row.interestedFaculty]++;
  }
  if (row.department) {
    if (!deptTotals[row.department]) deptTotals[row.department] = 0;
    deptTotals[row.department]++;
    const key = `${row.interestedFaculty}||${row.department}`;
    if (!crossTab[key]) crossTab[key] = { faculty: row.interestedFaculty, dept: row.department, count: 0 };
    crossTab[key].count++;
  }
}

console.log('=== CLEAN FACULTIES ===');
Object.entries(facultyTotals)
  .sort((a, b) => b[1] - a[1])
  .forEach(([f, c], i) => console.log(`${i+1}. ${f}: ${c} students`));

console.log('\n=== DEPARTMENTS PER FACULTY ===');
Object.entries(crossTab)
  .sort((a, b) => b[1].count - a[1].count)
  .forEach(([k, v]) => console.log(`${v.faculty} → ${v.dept}: ${v.count}`));

console.log(`\nTotal students: ${deduped.length}`);
console.log(`Total faculties: ${Object.keys(facultyTotals).length}`);
console.log(`Total departments: ${Object.keys(deptTotals).length}`);
console.log(  `File saved: combined_final.csv`);
