const express = require('express');
const router = express.Router();
const multer = require('multer');
const supabase = require('../config/supabase');
const { requireAuth, requireRole } = require('../middleware/auth');
const { logActivity } = require('../utils/logger');

let xlsx;
try { xlsx = require('xlsx'); }
catch (e) { console.error('xlsx not installed. Run npm install in backend/.'); }

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 20 * 1024 * 1024 } });

// ── NORMALIZATION MAPS ─────────────────────────────────────────────────────
// The 4 canonical faculties
const CANONICAL_FACULTIES = {
  health: 'Faculty of Health Sciences',
  computer: 'Faculty of Computer and Information Science',
  business: 'Faculty of Business and Management Science',
  agriculture: 'Faculty of Agricultural Sciences',
};

const FACULTY_MAP = {
  // Faculty of Health Sciences (85+ variants in Excel)
  'faculty of health science': 'Faculty of Health Sciences',
  'faculty of health sciences': 'Faculty of Health Sciences',
  'faculty of helth science': 'Faculty of Health Sciences',
  'faculty of healty science': 'Faculty of Health Sciences',
  'faculty of health sicence': 'Faculty of Health Sciences',
  'faculty of health science': 'Faculty of Health Sciences',
  'health science': 'Faculty of Health Sciences',
  'health sciences': 'Faculty of Health Sciences',
  'faculty of health': 'Faculty of Health Sciences',
  'faculty health sciences': 'Faculty of Health Sciences',
  'faculty of health sciences': 'Faculty of Health Sciences',
  'faculty of  health sciences': 'Faculty of Health Sciences',
  'facultry of health sciences': 'Faculty of Health Sciences',
  'faculty oh health science': 'Faculty of Health Sciences',
  'faculty of healty science': 'Faculty of Health Sciences',
  'faculty of helth science': 'Faculty of Health Sciences',
  'faculty of health science': 'Faculty of Health Sciences',
  'faculty of health': 'Faculty of Health Sciences',
  'facalty of health science': 'Faculty of Health Sciences',
  'faculty health science': 'Faculty of Health Sciences',
  // Faculty of Computer and Information Science (29+ variants in Excel)
  'faculty of computer and information science': 'Faculty of Computer and Information Science',
  'faculty of computer and information': 'Faculty of Computer and Information Science',
  'faculty of computer information science': 'Faculty of Computer and Information Science',
  'faculty of comuter and information science': 'Faculty of Computer and Information Science',
  'faculty of cumputer and information science': 'Faculty of Computer and Information Science',
  'faculty of cumputer and information science': 'Faculty of Computer and Information Science',
  'faculty of coputar information and management science': 'Faculty of Computer and Information Science',
  'faculty of computing and technology': 'Faculty of Computer and Information Science',
  'faculty of computer technology': 'Faculty of Computer and Information Science',
  'computing and technology': 'Faculty of Computer and Information Science',
  'faculty of computer science': 'Faculty of Computer and Information Science',
  'faculty of computer': 'Faculty of Computer and Information Science',
  'faculty of information technology': 'Faculty of Computer and Information Science',
  'information technology': 'Faculty of Computer and Information Science',
  'faculty of it': 'Faculty of Computer and Information Science',
  'faculty of computer and information sciences': 'Faculty of Computer and Information Science',
  'faculty of computer information Science': 'Faculty of Computer and Information Science',
  'faculty of computer and  information': 'Faculty of Computer and Information Science',
  'faculty of  comuter and information science': 'Faculty of Computer and Information Science',
  'facult of compuret and information siciense': 'Faculty of Computer and Information Science',
  'faculty of coputar information  and management science': 'Faculty of Computer and Information Science',
  'faculty of computer and information Sciences': 'Faculty of Computer and Information Science',
  'facuty of computer and information science': 'Faculty of Computer and Information Science',
  'faculty of computer Science': 'Faculty of Computer and Information Science',
  'faculty of computer and information science': 'Faculty of Computer and Information Science',
  // Faculty of Business and Management Science (37+ variants in Excel)
  'faculty of business and management science': 'Faculty of Business and Management Science',
  'faculty of business and administration': 'Faculty of Business and Management Science',
  'faculty of business and management': 'Faculty of Business and Management Science',
  'faculty of business and administration science': 'Faculty of Business and Management Science',
  'faculty of business and management sciences': 'Faculty of Business and Management Science',
  'faculty of business and managment science': 'Faculty of Business and Management Science',
  'faculty of business and managemant sciences': 'Faculty of Business and Management Science',
  'faculty of business and managment science': 'Faculty of Business and Management Science',
  'faculty of business and management sciences': 'Faculty of Business and Management Science',
  'faculty of business and management  science': 'Faculty of Business and Management Science',
  'faculty of business and management Science': 'Faculty of Business and Management Science',
  'faculty of business and management science': 'Faculty of Business and Management Science',
  'faculty of business and management sicience': 'Faculty of Business and Management Science',
  'faculty of business and management scienc': 'Faculty of Business and Management Science',
  'faculty of business and management sciences': 'Faculty of Business and Management Science',
  'faculty of business and management science': 'Faculty of Business and Management Science',
  'faculty of business management': 'Faculty of Business and Management Science',
  'faculty of business': 'Faculty of Business and Management Science',
  'faculty of management': 'Faculty of Business and Management Science',
  'faculty of business administration': 'Faculty of Business and Management Science',
  'faculty of bussiness and management science': 'Faculty of Business and Management Science',
  'faculty of business and management  science': 'Faculty of Business and Management Science',
  'faculty of business and management science': 'Faculty of Business and Management Science',
  'faculty of business and management Science': 'Faculty of Business and Management Science',
  'faculty of business and management science': 'Faculty of Business and Management Science',
  'faculty  of business and management science': 'Faculty of Business and Management Science',
  'faculty of business and managemant Sciences': 'Faculty of Business and Management Science',
  // Faculty of Agricultural Sciences (12+ variants in Excel)
  'faculty of agricultural science': 'Faculty of Agricultural Sciences',
  'faculty of agricultural sciences': 'Faculty of Agricultural Sciences',
  'faculty of agriculture': 'Faculty of Agricultural Sciences',
  'agriculture': 'Faculty of Agricultural Sciences',
  'faculty of agrigultural sciences': 'Faculty of Agricultural Sciences',
  'faculty of agrigultural science': 'Faculty of Agricultural Sciences',
  'faculty of agricutrul sciences': 'Faculty of Agricultural Sciences',
  'facculty of agriculture': 'Faculty of Agricultural Sciences',
  'facalty of agriculture science': 'Faculty of Agricultural Sciences',
  'faculty of agriculture science': 'Faculty of Agricultural Sciences',
  'faculty of agricultural': 'Faculty of Agricultural Sciences',
  'faculty of agriculture': 'Faculty of Agricultural Sciences',
  'faculth of agriculture': 'Faculty of Agricultural Sciences',
  'faculty of agriculture': 'Faculty of Agricultural Sciences',
  'facuty of agriculture': 'Faculty of Agricultural Sciences',
  'faculty of agricultural sciences': 'Faculty of Agricultural Sciences',
  // Engineering (mapped to Others since it's not a canonical faculty)
  'faculty of engineering': 'Others',
  'faculty of enginering': 'Others',
  'faculty of enginering': 'Others',
  'facult of enginering': 'Others',
  'facult of engineering': 'Others',
  'faculty of enginering': 'Others',
  // Fallbacks
  'others': 'Others',
  'othar faculty': 'Others',
};

const DEPT_MAP = {
  // Information Technology (all variants from Excel)
  'information technology': 'Information Technology',
  'information teachnology': 'Information Technology',
  'informationtech': 'Information Technology',
  'it': 'Information Technology',
  'networking': 'Information Technology',
  'cypersecurity': 'Information Technology',
  'cybersecurity': 'Information Technology',
  'department of information technology': 'Information Technology',
  'department of information': 'Information Technology',
  'department of it': 'Information Technology',
  'informatino technology': 'Information Technology',
  'information technolog': 'Information Technology',
  'information technolgy': 'Information Technology',
  // Medical Laboratory Science (all variants from Excel)
  'medical laboratory science': 'Medical Laboratory Science',
  'medical laboratory': 'Medical Laboratory Science',
  'medical lab': 'Medical Laboratory Science',
  'department of medical laboratory': 'Medical Laboratory Science',
  'department of medical laboratory science': 'Medical Laboratory Science',
  'medical laborotory': 'Medical Laboratory Science',
  'medical labarotory': 'Medical Laboratory Science',
  'midical laboratory': 'Medical Laboratory Science',
  'midical  laboratory': 'Medical Laboratory Science',
  'department of medical laboratory': 'Medical Laboratory Science',
  'medical laboratory science': 'Medical Laboratory Science',
  // Nursing (all variants from Excel)
  'nursing': 'Nursing',
  'narsin': 'Nursing',
  'narsin': 'Nursing',
  'nursing': 'Nursing',
  'nursin': 'Nursing',
  'department of nursing': 'Nursing',
  'department of narsing': 'Nursing',
  'department of nursing': 'Nursing',
  'narsing': 'Nursing',
  // Midwifery (all variants from Excel)
  'midwifery': 'Midwifery',
  'midiwifery': 'Midwifery',
  'midwifery': 'Midwifery',
  'department of midwifery': 'Midwifery',
  'department of midwifery': 'Midwifery',
  // Public Health (all variants from Excel)
  'public health': 'Public Health',
  'public healty': 'Public Health',
  'public helth': 'Public Health',
  'public helty': 'Public Health',
  'public healty': 'Public Health',
  'public helth': 'Public Health',
  'department of public health': 'Public Health',
  'department of public  health': 'Public Health',
  'dpertment of public health': 'Public Health',
  'public healty': 'Public Health',
  // Nutrition (all variants from Excel)
  'nutrition': 'Nutrition',
  'nutration': 'Nutrition',
  'nutiriton': 'Nutrition',
  'nutrion': 'Nutrition',
  'department of nutrition': 'Nutrition',
  'department of nutration': 'Nutrition',
  'nutiriton': 'Nutrition',
  'nutration': 'Nutrition',
  // Business Administration (all variants from Excel)
  'business administration': 'Business Administration',
  'business administrarion': 'Business Administration',
  'business administraion': 'Business Administration',
  'business administaration': 'Business Administration',
  'businesss administration': 'Business Administration',
  'business administrarion': 'Business Administration',
  'business administration': 'Business Administration',
  'department of business administration': 'Business Administration',
  'business administration': 'Business Administration',
  'business  of administration': 'Business Administration',
  'business administration': 'Business Administration',
  // Public Administration (all variants from Excel)
  'public administration': 'Public Administration',
  'public administrarion': 'Public Administration',
  'public administratiom': 'Public Administration',
  'public adminastaration': 'Public Administration',
  'public adminastaration': 'Public Administration',
  'pulic administration': 'Public Administration',
  'public adminastaration': 'Public Administration',
  'department of public administration': 'Public Administration',
  'public  administration': 'Public Administration',
  'public administration': 'Public Administration',
  'public administration': 'Public Administration',
  'public ADMINISTRATION': 'Public Administration',
  'public administrartion': 'Public Administration',
  'public administrarion': 'Public Administration',
  'public administrarion': 'Public Administration',
  // Agriculture (all variants from Excel)
  'agricultural': 'Agriculture',
  'agriculture': 'Agriculture',
  'department of agriculture': 'Agriculture',
  'agriculture': 'Agriculture',
  'agricultur': 'Agriculture',
  'department of agriculture': 'Agriculture',
  // Health Science (from dept column)
  'health science': 'Others',
  'faculty helth': 'Others',
  'fuculty helth': 'Others',
  // Engineering (mapped to Others)
  'engineering': 'Others',
  'civil enginering': 'Others',
  'sevil enginering': 'Others',
  'civil engineerig': 'Others',
  'civic engineriing': 'Others',
  'civil engineering': 'Others',
  // Medical specialties (mapped to Others)
  'medicine': 'Others',
  'medical surgery': 'Others',
  'medical sergery': 'Others',
  'midicine and surgery': 'Others',
  'department of surgery': 'Others',
  'department of surgery': 'Others',
  'medicience': 'Others',
  // Fallback
  'othar': 'Others',
};

const DEPT_FACULTY_MAP = {
  'Nursing': 'Faculty of Health Sciences',
  'Midwifery': 'Faculty of Health Sciences',
  'Public Health': 'Faculty of Health Sciences',
  'Medical Laboratory Science': 'Faculty of Health Sciences',
  'Nutrition': 'Faculty of Health Sciences',
  'Information Technology': 'Faculty of Computer and Information Science',
  'Business Administration': 'Faculty of Business and Management Science',
  'Public Administration': 'Faculty of Business and Management Science',
  'Agriculture': 'Faculty of Agricultural Sciences',
  'Engineering': 'Faculty of Agricultural Sciences',
  'Others': null,
};

const SCHOOL_MAP = {
  // Al-Macrifa variants
  'al-macrifa': 'Al-Macrifa',
  'al macrifa': 'Al-Macrifa',
  'almacrifa': 'Al-Macrifa',
  // Macruuf variants
  'ma,ruf': 'Macruuf',
  'macruuf': 'Macruuf',
  'maruf': 'Macruuf',
  'maaruf': 'Macruuf',
  // Howl-Wadaag
  'h/wadaag': 'Howl-Wadaag',
  'howl wadaag': 'Howl-Wadaag',
  'howlwadaag': 'Howl-Wadaag',
  // Sh. Aweys
  'sh.aways': 'Sh. Aweys',
  'sh aways': 'Sh. Aweys',
  'sh aweys': 'Sh. Aweys',
  'sh. aways': 'Sh. Aweys',
  'sh.aweys': 'Sh. Aweys',
  'shaways': 'Sh. Aweys',
  'shaweys': 'Sh. Aweys',
  'sheekh aweys': 'Sh. Aweys',
  // Salaaxudiin
  'salaahu diin': 'Salaaxudiin',
  'salaaxudiin': 'Salaaxudiin',
  'salahudiin': 'Salaaxudiin',
  'salaah diin': 'Salaaxudiin',
  // Kabaadir
  'k.waadir': 'Kabaadir',
  'kabaadir': 'Kabaadir',
  'k waadir': 'Kabaadir',
  // Baidoa
  'baidoa': 'Baidoa',
  'baydhabo': 'Baidoa',
  // Sheekh Asharow
  'sheekh asharow': 'Sheekh Asharow',
  'sh asharow': 'Sheekh Asharow',
  // SH.Aweys p.,s,s (sheet name variant)
  'sh aweys p s s': 'Sh. Aweys',
  // Rainbow
  'rainbow': 'Rainbow',
  // Mustafa Sheekh
  'mustafa sheekh': 'Mustafa Sheekh',
  'musdhafa pss': 'Mustafa Sheekh',
  'musdhafa': 'Mustafa Sheekh',
  'mustafa': 'Mustafa Sheekh',
  // Model
  'model': 'Model School',
  'bidoa model shool': 'Model School',
  'model school': 'Model School',
  // Dr. Ayuub
  'dr ayuub': 'Dr. Ayuub',
  'dr  ayuub pss': 'Dr. Ayuub',
  'dr.ayuub': 'Dr. Ayuub',
  // Sahal
  'sahal pss': 'Sahal PSS',
  'sahal': 'Sahal PSS',
  // Nuurul Islaam
  'nuurul islaam': 'Nuurul Islaam',
  'nuurl islaam': 'Nuurul Islaam',
  'nuurulislaam': 'Nuurul Islaam',
  // Mujamac Al Kuweyd
  'mujamac al kuweyd': 'Mujamac Al Kuweyd',
  'mujamac pss': 'Mujamac Al Kuweyd',
  'mujamac': 'Mujamac Al Kuweyd',
  'al kuweyd': 'Mujamac Al Kuweyd',
  'kuweyd': 'Mujamac Al Kuweyd',
  // Wadajir district schools
  'wadajir': 'Wadajir',
  'wadajir pss': 'Wadajir',
  // Hodan district schools
  'hodan': 'Hodan',
  // Wardhiigle / Wardhigley
  'wardhiigle': 'Wardhiigley',
  'wardhigley': 'Wardhiigley',
  'wardhiigley': 'Wardhiigley',
  // Kaaraan / Karaan
  'kaaraan': 'Kaaraan',
  'karaan': 'Kaaraan',
  // Boondheere
  'boondheere': 'Boondheere',
  'bondhere': 'Boondheere',
  // Xamar Weyne
  'xamar weyne': 'Xamar Weyne',
  'hamar weyne': 'Xamar Weyne',
  // Yaqshid
  'yaqshid': 'Yaqshid',
  // Shibis
  'shibis': 'Shibis',
  // Waberi
  'waberi': 'Waberi',
  // Dharkenley
  'dharkenley': 'Dharkenley',
  'dharkeynley': 'Dharkenley',
  // Heliwa
  'heliwa': 'Heliwa',
  'helliwa': 'Heliwa',
  // Abdiaziz
  'abdiaziz': 'Abdiaziz',
  'cabdiasis': 'Abdiaziz',
};

const SOURCE_MAP = {
  'school visit program': 'School Visit Program',
  'school visit programe': 'School Visit Program',
  'shool visit program': 'School Visit Program',
  'shool visit programme': 'School Visit Program',
  'school visit': 'School Visit Program',
  'shool visit': 'School Visit Program',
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
  'social media': 'Social Media',
  'social': 'Social Media',
  'facebook': 'Social Media',
  'whatsapp': 'Social Media',
  'advertisement': 'Advertisement',
  'advertising': 'Advertisement',
  'advert': 'Advertisement',
  'ad': 'Advertisement',
  'other': 'Other',
};

function isValidFacultyName(name) {
  if (!name) return false;
  const n = name.toLowerCase().trim();
  if (SCHOOL_MAP[n]) return false;
  const vals = Object.values(SCHOOL_MAP).map(v => v.toLowerCase());
  if (vals.includes(n)) return false;
  if (n.includes('school') || n.includes('dugsi')) return false;
  return true;
}

function isValidDeptName(name) {
  if (!name) return false;
  const n = name.toLowerCase().trim();
  if (FACULTY_MAP[n] || SCHOOL_MAP[n]) return false;
  const facVals = Object.values(FACULTY_MAP).map(v => v.toLowerCase());
  const schVals = Object.values(SCHOOL_MAP).map(v => v.toLowerCase());
  if (facVals.includes(n) || schVals.includes(n)) return false;
  if (n.includes('kuliyad') || n.includes('dugsi')) return false;
  return true;
}

const normalizeCache = new Map();

function normalize(val, map) {
  if (!val) return null;
  const cacheKey = val + '|' + (map === SCHOOL_MAP ? 'S' : map === DEPT_MAP ? 'D' : map === FACULTY_MAP ? 'F' : map === SOURCE_MAP ? 'I' : 'O');
  const cached = normalizeCache.get(cacheKey);
  if (cached !== undefined) return cached;
  
  const cleaned = String(val).trim().replace(/\s+/g, ' ');
  const key = cleaned.toLowerCase().replace(/[^a-z0-9\s\/]/g, '').replace(/\s+/g, ' ').trim();
  let result = map[key] || null;
  
  if (!result) {
    const altKey = cleaned.toLowerCase().trim().replace(/\s+/g, '');
    for (const [mk, mv] of Object.entries(map)) {
      if (mk.replace(/\s+/g, '') === altKey) { result = mv; break; }
    }
  }
  
  result = result || null;
  normalizeCache.set(cacheKey, result);
  return result;
}

function normalizeFaculty(val) { 
  if (!val) return 'Others';
  const s = String(val).toLowerCase().trim().replace(/\s+/g, ' ');
  // Try exact MAP match first
  const mapResult = normalize(val, FACULTY_MAP);
  if (mapResult) return mapResult;
  // Keyword-based fallback
  if (s.includes('engineering') || s.includes('enginering')) return 'Others';
  if (s.includes('health') || s.includes('helth') || s.includes('caafimaad') || s.includes('nurs') || s.includes('midwi')) return 'Faculty of Health Sciences';
  if (s.includes('comput') || s.includes('informat') || /\bit\b/.test(s)) return 'Faculty of Computer and Information Science';
  if (s.includes('business') || s.includes('manage') || s.includes('maamul')) return 'Faculty of Business and Management Science';
  if (s.includes('agricul') || s.includes('agric') || s.includes('beero')) return 'Faculty of Agricultural Sciences';
  return 'Others'; 
}

function normalizeDepartment(val) { 
  if (!val) return null;
  const s = String(val).toLowerCase().trim().replace(/\s+/g, ' ');
  // Try exact MAP match first
  const mapResult = normalize(val, DEPT_MAP);
  if (mapResult) return mapResult;
  // Keyword-based fallback
  if (s.includes('nurs') || s.includes('nars')) return 'Nursing';
  if (s.includes('midwi') || s.includes('midiw')) return 'Midwifery';
  if (s.includes('nutri') || s.includes('nutra') || s.includes('nafaq')) return 'Nutrition';
  if (s.includes('public health') || s.includes('caafimaadka guud')) return 'Public Health';
  if (s.includes('medical') && s.includes('lab')) return 'Medical Laboratory Science';
  if (s.includes('baarit') || s.includes('labaratory') || s.includes('laborotory') || s.includes('laboratory') || s.includes('labaratory')) return 'Medical Laboratory Science';
  if (s.includes('information technology') || s.includes('informat') || s === 'it') return 'Information Technology';
  if (s.includes('business admin') || s.includes('ganacsi')) return 'Business Administration';
  if (s.includes('public admin') || s.includes('maamul')) return 'Public Administration';
  if (s.includes('agricul') || s.includes('agric') || s.includes('beero')) return 'Agriculture';
  if (s.includes('engineering') || s.includes('enginering') || s.includes('civil')) return 'Others';
  if (s.includes('medic') || s.includes('surgery') || s.includes('sergery')) return 'Others';
  if (s.includes('health science') || s.includes('health sciences')) return 'Others';
  return null; 
}
function normalizeSchool(val) { 
  if (!val || String(val).trim() === '') return null;
  return normalize(val, SCHOOL_MAP) || String(val).trim(); 
}
function normalizeSource(val) {
  if (!val) return 'Other';
  const r = normalize(val, SOURCE_MAP);
  if (r) return r;
  const s = String(val).toLowerCase().trim().replace(/[\s_\-]/g, '');
  if (s.includes('school') || s.includes('visit') || s.includes('program') || s.includes('dugsi')) return 'School Visit Program';
  if (s.includes('facebook') || s.includes('whatsapp') || s.includes('instagram') || s.includes('tiktok') || s.includes('social') || s.includes('online')) return 'Social Media';
  if (s.includes('friend') || s.includes('relative') || s.includes('family') || s.includes('wadaag') || s.includes('xiriir')) return 'Friends/Relatives';
  if (s.includes('ad') || s.includes('poster') || s.includes('tv') || s.includes('radio') || s.includes('faafin') || s.includes('bandhig')) return 'Advertisement';
  return 'Other';
}

function normalizeShift(val) {
  if (!val) return 'full_time';
  const s = String(val).toLowerCase().trim();
  if (s.includes('full') || s.startsWith('f')) return 'full_time';
  return 'part_time';
}

function parseWantsToStudy(val) {
  if (!val) return true;
  const s = String(val).toLowerCase().trim();
  return !(s === 'no' || s === 'n' || s === 'maya' || s.startsWith('not'));
}

function extractGradYear(val) {
  if (!val) return null;
  const m = String(val).match(/(\d{4})/);
  return m ? parseInt(m[1]) : null;
}

function extractVisitDate(val) {
  if (!val) return null;
  const s = String(val).trim();
  try { const d = new Date(s); if (!isNaN(d.getTime())) return d.toISOString().split('T')[0]; } catch (e) {}
  const parts = s.split(/[\/\-]/);
  if (parts.length === 3) {
    let [a, b, c] = parts.map(p => parseInt(p.trim()));
    if (c < 100) c += 2000;
    let month, day;
    if (a > 12 && b <= 12) { day = a; month = b; } else { month = a; day = b; }
    if (month < 1 || month > 12 || day < 1 || day > 31) return null;
    return `${c}-${String(month).padStart(2,'0')}-${String(day).padStart(2,'0')}`;
  }
  return null;
}

const COL_PATTERNS = {
  student_name: ['name', 'student name', 'full name', 'ardey', 'magac', 'magaca', 'names', 'student'],
  student_id: ['student id', 'student_id'],
  phone: ['phone', 'phone number', 'tel', 'mobile', 'xiriir', 'taleefan', 'telefoon', 'phone no', 'cell'],
  school: [
    'school', 'school name', 'high school', 'dugsi', 'dugsiga', 'dugsida',
    'iskuul', 'iskuulka', 'secondary school', 'prep school', 'pss',
    'school attended', 'attending school', 'former school', 'previous school'
  ],
  graduation_year: ['graduation', 'graduation year', 'year', 'sanad', 'sanadka', 'qalinjabin', 'grad year', 'class of'],
  visit_date: ['visit', 'visit date', 'date of visit', 'date', 'tarikh', 'taariikh', 'visited'],
  wants_to_study: ['want study', 'wants to study', 'interested', 'yes/no', 'response', 'jawaan', 'jawaab', 'doonaya', 'study interest'],
  positive_reasons: ['positive reasons', 'positive reason', 'reasons', 'reason', 'sabab', 'sababta'],
  negative_reasons: ['negative reasons', 'negative reason'],
  interested_faculty: ['faculty', 'interested faculty', 'faculty name', 'kuliyad', 'kuliyada'],
  department: ['department', 'dept', 'major', 'program', 'qeybta', 'faculty of cumputer and information science', 'faculty of computer and information science'],
  shift: ['shift', 'interested shift', 'waqtiga', 'gelinka', 'waqti', 'time', 'full time', 'part time'],
  source: ['source', 'info_source', 'info source', 'heard about', 'attribution', 'how did you hear', 'referred', 'maqashay', 'faafinta', 'how heard'],
  comments: ['comments', 'comment', 'faallo', 'faahfaahin', 'notes', 'remarks'],
};

function findHeaderRow(rawRows) {
  // English and Somali keywords to detect the header row
  const keywords = [
    'student', 'name', 'phone', 'school', 'faculty', 'department',
    'shift', 'source', 'visit', 'graduation', 'magac', 'dugsi',
    'xiriir', 'kuliyad', 'sanad', 'tarikh', 'ardey', 'waqti'
  ];
  for (let i = 0; i < Math.min(rawRows.length, 8); i++) {
    const row = rawRows[i];
    if (!row || !Array.isArray(row)) continue;
    const text = row.filter(c => c !== undefined && c !== null).map(c => String(c).toLowerCase().trim()).join(' ');
    // Reject rows that look like data (contain phone numbers or dates)
    if (/\d{7,}/.test(text)) continue;
    if (/\d{4}[\-\/]\d{2}/.test(text)) continue;
    let matchCount = 0;
    for (const kw of keywords) { if (text.includes(kw)) matchCount++; }
    // Accept row if it matches 2+ keywords (relaxed from 3 for Somali-only sheets)
    if (matchCount >= 2) return i;
  }
  return -1; // No header found
}

// Fallback column mapping for sheets with no header row (positional)
const POSITIONAL_COL_MAP = {
  student_name: 0,
  phone: 1,
  school: 2,
  graduation_year: 3,
  visit_date: 4,
  wants_to_study: 5,
  positive_reasons: 6,
  negative_reasons: 7,
  interested_faculty: 8,
  department: 9,
  shift: 10,
  source: 11,
  comments: 12,
};

function buildColumnMap(headerRow) {
  const map = {};
  if (!headerRow || !Array.isArray(headerRow)) return map;
  // Phase 1: Exact match only
  headerRow.forEach((cell, idx) => {
    if (cell === undefined || cell === null) return;
    const raw = String(cell).toLowerCase().trim();
    const val = raw.replace(/[\s_\-]/g, '');
    for (const [key, patterns] of Object.entries(COL_PATTERNS)) {
      if (map[key] !== undefined) continue;
      for (const pat of patterns) {
        if (val === pat.toLowerCase().replace(/[\s_\-]/g, '') || raw === pat.toLowerCase().trim()) {
          map[key] = idx;
          break;
        }
      }
    }
  });
  // Phase 2: Contains match for longer patterns (>4 chars) on unmatched keys
  for (const [key, patterns] of Object.entries(COL_PATTERNS)) {
    if (map[key] !== undefined) continue;
    const longPats = patterns.filter(p => p.replace(/[\s_\-]/g, '').length > 4);
    for (const pat of longPats) {
      const cleanPat = pat.toLowerCase().replace(/[\s_\-]/g, '');
      if (!cleanPat) continue;
      for (let idx = 0; idx < headerRow.length; idx++) {
        if (map[key] !== undefined) break;
        const cell = headerRow[idx];
        if (cell === undefined || cell === null) continue;
        const val = String(cell).toLowerCase().trim().replace(/[\s_\-]/g, '');
        if (val.includes(cleanPat)) { map[key] = idx; break; }
      }
    }
  }
  return map;
}

function getCell(row, colIdx) {
  if (colIdx === undefined || colIdx === null) return null;
  const val = row[colIdx];
  if (val === undefined || val === null) return null;
  const s = String(val).trim();
  return s || null;
}

// ── In-memory caches (shared across the import) ─────────────────────────
const schoolCache = {};
const facultyCache = {};
const deptCache = {};

const pool = supabase.pool;

// ── GET /api/admin/import/template ──────────────────────────────────────
router.get('/template', requireAuth, requireRole(['admin']), (req, res) => {
  if (!xlsx) return res.status(500).json({ error: 'Excel parser not installed.' });

  const wb = xlsx.utils.book_new();
  const wsData = [
    ['Student', 'Name', 'Phone', 'School', 'Faculty', 'Department', 'Shift', 'Source', 'Visit', 'Graduation'],
    ['', 'John Doe', '+252612345678', 'Al-Macrifa', 'Faculty of Health Sciences', 'Nursing', 'Full', 'School Visit Program', '2026-01-15', '2025']
  ];
  const ws = xlsx.utils.aoa_to_sheet(wsData);
  ws['!cols'] = [{ wch: 8 }, { wch: 20 }, { wch: 18 }, { wch: 18 }, { wch: 32 }, { wch: 22 }, { wch: 10 }, { wch: 22 }, { wch: 14 }, { wch: 14 }];
  xlsx.utils.book_append_sheet(wb, ws, 'Template');

  const buf = xlsx.write(wb, { type: 'buffer', bookType: 'xlsx' });
  res.setHeader('Content-Disposition', 'attachment; filename="import-template.xlsx"');
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  return res.send(buf);
});

// ── POST /api/admin/import/excel ────────────────────────────────────────
// ── Bulk Insertion Helpers to Eliminate Network Latency ──────────────────
async function bulkInsertSchools(client, schoolNames) {
  if (schoolNames.length === 0) return {};
  const values = [];
  const placeholders = schoolNames.map((name, i) => {
    values.push(name);
    return `($${i + 1})`;
  }).join(', ');
  
  const query = `
    INSERT INTO schools (name) 
    VALUES ${placeholders} 
    ON CONFLICT (name) DO UPDATE SET name = EXCLUDED.name 
    RETURNING id, name
  `;
  const res = await client.query(query, values);
  const map = {};
  res.rows.forEach(r => {
    map[r.name.toLowerCase().trim()] = r.id;
  });
  return map;
}

async function bulkInsertSources(client, sourceNames) {
  if (sourceNames.length === 0) return {};
  const values = [];
  const placeholders = sourceNames.map((name, i) => {
    values.push(name);
    return `($${i + 1})`;
  }).join(', ');
  
  const query = `
    INSERT INTO information_sources (name) 
    VALUES ${placeholders} 
    ON CONFLICT (name) DO UPDATE SET name = EXCLUDED.name 
    RETURNING id, name
  `;
  const res = await client.query(query, values);
  const map = {};
  res.rows.forEach(r => {
    map[r.name.toLowerCase().trim()] = r.id;
  });
  return map;
}


async function bulkInsertFaculties(client, facultyNames) {
  if (facultyNames.length === 0) return {};
  const values = [];
  const placeholders = facultyNames.map((name, i) => {
    values.push(name);
    return `($${i + 1})`;
  }).join(', ');
  
  const query = `
    INSERT INTO faculties (name) 
    VALUES ${placeholders} 
    ON CONFLICT (name) DO UPDATE SET name = EXCLUDED.name 
    RETURNING id, name
  `;
  const res = await client.query(query, values);
  const map = {};
  res.rows.forEach(r => {
    map[r.name.toLowerCase().trim()] = r.id;
  });
  return map;
}

async function bulkInsertDepartments(client, deptsList) {
  if (deptsList.length === 0) return {};
  const values = [];
  const placeholders = deptsList.map((d, i) => {
    values.push(d.name, d.facultyId);
    const offset = i * 2;
    return `($${offset + 1}, $${offset + 2})`;
  }).join(', ');
  
  const query = `
    INSERT INTO departments (name, faculty_id) 
    VALUES ${placeholders} 
    ON CONFLICT (name, faculty_id) DO UPDATE SET name = EXCLUDED.name 
    RETURNING id, name, faculty_id
  `;
  const res = await client.query(query, values);
  const map = {};
  res.rows.forEach(r => {
    map[`${r.name.toLowerCase().trim()}|${r.faculty_id}`] = r.id;
  });
  return map;
}

async function bulkInsertStudents(client, studentsList) {
  if (studentsList.length === 0) return {};
  const map = {};
  const chunkSize = 1000;
  
  for (let c = 0; c < studentsList.length; c += chunkSize) {
    const chunk = studentsList.slice(c, c + chunkSize);
    const values = [];
    const placeholders = chunk.map((s, i) => {
      values.push(s.name, s.phoneNumber, s.schoolId, s.graduationYear);
      return `($${i * 4 + 1}, $${i * 4 + 2}, $${i * 4 + 3}, $${i * 4 + 4})`;
    }).join(', ');
    
    const query = `
      INSERT INTO students (name, phone_number, school_id, graduation_year)
      VALUES ${placeholders}
      ON CONFLICT (phone_number) 
      DO UPDATE SET 
        name = EXCLUDED.name, 
        school_id = COALESCE(EXCLUDED.school_id, students.school_id), 
        graduation_year = COALESCE(EXCLUDED.graduation_year, students.graduation_year)
      RETURNING id, phone_number
    `;
    const res = await client.query(query, values);
    res.rows.forEach(r => {
      map[r.phone_number] = r.id;
    });
  }
  return map;
}

async function bulkInsertEvaluations(client, evalsList) {
  if (evalsList.length === 0) return;
  const chunkSize = 500;
  
  for (let c = 0; c < evalsList.length; c += chunkSize) {
    const chunk = evalsList.slice(c, c + chunkSize);
    const values = [];
    const placeholders = chunk.map((e, i) => {
      values.push(
        e.studentId, e.dateOfVisit, e.wantsToStudy, e.yesReasons, e.noReasons,
        e.facultyId, e.departmentId, e.studyShift, e.sourceId, e.comments,
        e.status, e.submittedBy
      );
      const offset = i * 12;
      return `($${offset + 1}, $${offset + 2}, $${offset + 3}, $${offset + 4}, $${offset + 5}, $${offset + 6}, $${offset + 7}, $${offset + 8}, $${offset + 9}, $${offset + 10}, $${offset + 11}, $${offset + 12})`;
    }).join(', ');
    
    const query = `
      INSERT INTO evaluations (student_id, date_of_visit, wants_to_study, yes_reasons, no_reasons, faculty_id, department_id, study_shift, source_id, comments, status, submitted_by)
      VALUES ${placeholders}
    `;
    await client.query(query, values);
  }
}

// ── POST /api/admin/import/inspect (DEBUG) ─────────────────────────────
router.post('/inspect', requireAuth, requireRole(['admin']), upload.single('file'), async (req, res) => {
  if (!xlsx) return res.status(500).json({ error: 'xlsx not installed.' });
  if (!req.file) return res.status(400).json({ error: 'No file uploaded.' });
  try {
    const workbook = xlsx.read(req.file.buffer, { type: 'buffer', cellDates: true });
    const results = [];
    for (const sheetName of workbook.SheetNames) {
      const rawRows = xlsx.utils.sheet_to_json(workbook.Sheets[sheetName], { defval: null, raw: false, header: 1 });
      if (!rawRows || rawRows.length === 0) { results.push({ sheet: sheetName, error: 'empty' }); continue; }
      const headerIdx = findHeaderRow(rawRows);
      const headerRow = rawRows[headerIdx];
      const colMap = buildColumnMap(headerRow);
      const sampleRows = [];
      for (let i = headerIdx + 1; i < Math.min(headerIdx + 4, rawRows.length); i++) {
        const row = rawRows[i];
        if (!row) continue;
        sampleRows.push({
          raw_row: row,
          parsed: {
            student_name: getCell(row, colMap.student_name),
            phone: getCell(row, colMap.phone),
            school: getCell(row, colMap.school),
            school_normalized: normalizeSchool(getCell(row, colMap.school)),
            faculty: getCell(row, colMap.interested_faculty),
            department: getCell(row, colMap.department),
          }
        });
      }
      results.push({
        sheet: sheetName,
        total_rows: rawRows.length,
        header_row_index: headerIdx,
        header_row_raw: headerRow,
        column_map: colMap,
        sample_rows: sampleRows
      });
    }
    res.json({ results });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// ── POST /api/admin/import/excel ────────────────────────────────────────
router.post('/excel', requireAuth, requireRole(['admin']), upload.single('file'), async (req, res) => {
  if (!xlsx) return res.status(500).json({ error: 'Excel parser not installed.' });
  if (!req.file) return res.status(400).json({ error: 'Please upload an Excel file.' });

  normalizeCache.clear();

  const client = await pool.connect();
  try {
    // Pre-load caches (outside transaction — read-only)
    const schoolCache = {};
    const facultyCache = {};
    const deptCache = {};
    const sourceCache = {};

    const [facsRes, deptsRes, schsRes, srcsRes] = await Promise.all([
      client.query("SELECT id, name FROM faculties WHERE is_deleted = false"),
      client.query("SELECT id, name, faculty_id FROM departments WHERE is_deleted = false"),
      client.query("SELECT id, name FROM schools WHERE is_deleted = false"),
      client.query("SELECT id, name FROM information_sources WHERE is_deleted = false"),
    ]);
    
    facsRes.rows.forEach(f => { facultyCache[f.name.toLowerCase().trim()] = f.id; });
    deptsRes.rows.forEach(d => { deptCache[`${d.name.toLowerCase().trim()}|${d.faculty_id}`] = d.id; });
    schsRes.rows.forEach(s => { schoolCache[s.name.toLowerCase().trim()] = s.id; });
    srcsRes.rows.forEach(sr => { sourceCache[sr.name.toLowerCase().trim()] = sr.id; });

    const report = {
      total_sheets: 0,
      total_imported: 0,
      total_skipped: 0,
      total_failed: 0,
      sheets: []
    };

    const workbook = xlsx.read(req.file.buffer, { type: 'buffer', cellDates: true });
    report.total_sheets = workbook.SheetNames.length;

    const sheetsData = [];
    const newSchools = new Set();
    const newSources = new Set();
    const newFaculties = new Set();
    const uniqueDeptsParsed = new Set();
    const uniqueStudents = new Map();

    // Phase 1: Parse and normalize all Excel data in memory (no DB transaction needed)
    for (const sheetName of workbook.SheetNames) {
      const rawRows = xlsx.utils.sheet_to_json(workbook.Sheets[sheetName], { defval: null, raw: false, header: 1 });
      if (!rawRows || rawRows.length === 0) continue;

      const sd = { name: sheetName, rows_found: rawRows.length, imported: 0, skipped: 0, rows: [] };
      const headerIdx = findHeaderRow(rawRows);
      const colMap = headerIdx === -1 ? { ...POSITIONAL_COL_MAP } : buildColumnMap(rawRows[headerIdx]);

      // If the sheet has no school column, use the sheet name itself as the school for every row (if it is not a generic sheet name).
      // Also used as a per-row fallback when the school cell is blank.
      const isGenericSheet = ['sheet', 'evaluations', 'data', 'import', 'student', 'students', 'evaluation', 'form', 'responses', 'read', 'write', 'book', 'table', 'page', 'template'].some(g => sheetName.toLowerCase().includes(g));
      const sheetSchoolFallback = sheetName && !isGenericSheet ? normalizeSchool(sheetName.trim()) || sheetName.trim() : null;

      for (let i = (headerIdx === -1 ? 0 : headerIdx + 1); i < rawRows.length; i++) {
        const row = rawRows[i];
        if (!row || !Array.isArray(row)) { sd.skipped++; continue; }
        if (row.every(c => c === undefined || c === null || String(c).trim() === '')) { sd.skipped++; continue; }

        const studentName = getCell(row, colMap.student_name) || 'Unknown Student';
        const phoneNumber = getCell(row, colMap.phone) || 'N/A';
        // School: read from row cell first, fall back to sheet name if blank/missing
        const rawSchoolCell = getCell(row, colMap.school);
        const schoolName = normalizeSchool(rawSchoolCell) || sheetSchoolFallback;

        const gradYear = extractGradYear(getCell(row, colMap.graduation_year));
        const wantsToStudy = parseWantsToStudy(getCell(row, colMap.wants_to_study));
        const heardAboutSource = normalizeSource(getCell(row, colMap.source));
        const studyShift = normalizeShift(getCell(row, colMap.shift));
        const rawFaculty = getCell(row, colMap.interested_faculty);
        const rawDept = getCell(row, colMap.department);
        const posReasons = getCell(row, colMap.positive_reasons);
        const negReasons = getCell(row, colMap.negative_reasons);
        const comments = getCell(row, colMap.comments);
        
        const yesReasons = [];
        const noReasons = [];
        if (posReasons) { wantsToStudy ? yesReasons.push(posReasons) : noReasons.push(posReasons); }
        if (negReasons) { wantsToStudy ? yesReasons.push(negReasons) : noReasons.push(negReasons); }
        if (comments) { wantsToStudy ? yesReasons.push(comments) : noReasons.push(comments); }

        const visitDate = extractVisitDate(getCell(row, colMap.visit_date)) || new Date().toISOString().split('T')[0];

        // Queue schools and sources for insertion (they can grow dynamically)
        if (schoolName) {
          const key = schoolName.toLowerCase().trim();
          if (!schoolCache[key]) newSchools.add(schoolName);
        }
        if (heardAboutSource) {
          const key = heardAboutSource.toLowerCase().trim();
          if (!sourceCache[key]) newSources.add(heardAboutSource);
        }
        
        // Faculty/dept resolution
        let facultyName = null;
        const rawFacultyGuess = rawFaculty || rawDept;
        if (rawFacultyGuess) {
          const normalized = normalizeFaculty(rawFacultyGuess);
          if (normalized) {
            facultyName = normalized;
            const key = facultyName.toLowerCase().trim();
            if (!facultyCache[key]) {
              newFaculties.add(facultyName);
            }
          }
        }

        let deptName = null;
        if (rawDept && isValidDeptName(rawDept)) {
          const normalized = normalizeDepartment(rawDept);
          if (normalized) {
            deptName = normalized;
            // Override faculty to correct one based on department
            const correctFaculty = DEPT_FACULTY_MAP[deptName];
            if (correctFaculty) {
              facultyName = correctFaculty;
              const key = correctFaculty.toLowerCase().trim();
              if (!facultyCache[key]) newFaculties.add(correctFaculty);
            }
            if (facultyName) {
              uniqueDeptsParsed.add(`${deptName}|${facultyName}`);
            }
          }
        }

        // De-duplicate student records to insert only the latest information per phone number
        uniqueStudents.set(phoneNumber, {
          name: studentName,
          phoneNumber,
          schoolName,
          graduationYear: gradYear
        });

        sd.rows.push({
          studentName,
          phoneNumber,
          schoolName,
          graduationYear: gradYear,
          wantsToStudy,
          heardAboutSource,
          studyShift,
          facultyName,
          deptName,
          yesReasons,
          noReasons,
          comments,
          visitDate
        });
      }
      sheetsData.push(sd);
    }

    // Phase 2: Start transaction, then bulk insert all collected entities
    await client.query('BEGIN');
    if (newSchools.size > 0) {
      const insertedSchools = await bulkInsertSchools(client, Array.from(newSchools));
      Object.assign(schoolCache, insertedSchools);
    }
    if (newSources.size > 0) {
      const insertedSources = await bulkInsertSources(client, Array.from(newSources));
      Object.assign(sourceCache, insertedSources);
    }
    if (newFaculties.size > 0) {
      const insertedFaculties = await bulkInsertFaculties(client, Array.from(newFaculties));
      Object.assign(facultyCache, insertedFaculties);
    }
    const newDeptsToInsert = [];
    for (const pair of uniqueDeptsParsed) {
      const [deptName, facultyName] = pair.split('|');
      const facId = facultyCache[facultyName.toLowerCase().trim()];
      if (facId) {
        const cacheKey = `${deptName.toLowerCase().trim()}|${facId}`;
        if (!deptCache[cacheKey]) {
          newDeptsToInsert.push({ name: deptName, facultyId: facId });
        }
      }
    }
    if (newDeptsToInsert.length > 0) {
      const insertedDepts = await bulkInsertDepartments(client, newDeptsToInsert);
      Object.assign(deptCache, insertedDepts);
    }


    // Phase 3: Bulk Insert / Upsert Students
    const studentsList = [];
    for (const [_, s] of uniqueStudents.entries()) {
      const schoolId = s.schoolName ? schoolCache[s.schoolName.toLowerCase().trim()] : null;
      studentsList.push({
        name: s.name,
        phoneNumber: s.phoneNumber,
        schoolId,
        graduationYear: s.graduationYear
      });
    }
    const studentPhoneToIdMap = await bulkInsertStudents(client, studentsList);

    // Phase 4: Construct and Bulk Insert Evaluations
    const evaluationsList = [];
    for (const sd of sheetsData) {
      for (const r of sd.rows) {
        const studentId = studentPhoneToIdMap[r.phoneNumber];
        const sourceId = r.heardAboutSource ? sourceCache[r.heardAboutSource.toLowerCase().trim()] : null;
        const facultyId = r.facultyName ? facultyCache[r.facultyName.toLowerCase().trim()] : null;
        
        let departmentId = null;
        if (r.deptName && facultyId) {
          departmentId = deptCache[`${r.deptName.toLowerCase().trim()}|${facultyId}`] || null;
        }

        evaluationsList.push({
          studentId,
          dateOfVisit: r.visitDate,
          wantsToStudy: r.wantsToStudy,
          yesReasons: r.yesReasons,
          noReasons: r.noReasons,
          facultyId,
          departmentId,
          studyShift: r.studyShift,
          sourceId,
          comments: r.comments,
          status: 'pending',
          submittedBy: req.user.id
        });
        sd.imported++;
        report.total_imported++;
      }
      report.sheets.push({
        name: sd.name,
        rows_found: sd.rows_found,
        imported: sd.imported,
        skipped: sd.skipped
      });
      report.total_skipped += sd.skipped;
    }

    if (evaluationsList.length > 0) {
      await bulkInsertEvaluations(client, evaluationsList);
    }

    await client.query('COMMIT');

    try {
      await logActivity(req.user.id, 'IMPORT', 'evaluation', req.user.id,
        `Excel import: ${report.total_imported} imported, ${report.total_skipped} skipped. Sheets: ${report.total_sheets}`);
    } catch (_) {}

    return res.status(200).json({
      message: `Import completed! ${report.total_imported} evaluations imported successfully.`,
      report
    });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Import Error (Rolled Back):', err.message);
    return res.status(400).json({
      error: `Import failed and all changes were rolled back. Error: ${err.message}`
    });
  } finally {
    client.release();
  }
});

module.exports = router;
