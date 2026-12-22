// Hàm THUẦN: chuẩn hóa dòng Excel EAP thành { mssv, obj } đúng nhóm/trường của studentProfileSchema.
// Dữ liệu không có trường chính thức, hoặc không đọc được, nằm riêng trong obj.ImportExtra.
import { EAP_IMPORT_EXTRA_KEY } from '../schemas/eapStudentImport.js'
import { isValidMssv } from './studentJson.js'

const PLACEHOLDERS = new Set(['', '#n/a', '#value!', '#ref!', '#name?', '-none-', 'không có', 'khong co', '0000000000', '30/12/1899'])

// Giá trị ô -> chuỗi gọn; rỗng nếu là ô trống / giá trị giữ chỗ
const text = (v) => {
  if (v === null || v === undefined) return ''
  const s = (v instanceof Date ? v.toISOString().slice(0, 10) : String(v)).replace(/\s+/g, ' ').trim()
  return PLACEHOLDERS.has(s.toLowerCase()) ? '' : s.slice(0, 500)
}

const ymd = (y, m, d) => {
  const t = new Date(Date.UTC(y, m - 1, d))
  return t.getUTCFullYear() === y && t.getUTCMonth() === m - 1 && t.getUTCDate() === d ? t.toISOString().slice(0, 10) : ''
}

// Ngày: ô ngày, số serial Excel, 'dd/mm/yyyy' hoặc 'yyyy-mm-dd'. Ngoài khoảng năm hợp lý -> ''
export const toDate = (v, minYear, maxYear) => {
  let out = ''
  if (v instanceof Date) out = Number.isNaN(v.getTime()) ? '' : v.toISOString().slice(0, 10)
  else if (typeof v === 'number') out = v > 1000 && v < 80000 ? new Date(Date.UTC(1899, 11, 30) + Math.floor(v) * 86400000).toISOString().slice(0, 10) : ''
  else {
    const s = text(v)
    let m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/)
    if (m) out = ymd(+m[3], +m[2], +m[1])
    else if ((m = s.match(/^(\d{4})-(\d{2})-(\d{2})/))) out = ymd(+m[1], +m[2], +m[3])
  }
  const year = Number(out.slice(0, 4))
  return out && year >= minYear && year <= maxYear ? out : ''
}

// Một số điện thoại: +84 / 84 -> 0; thiếu số 0 đầu thì bổ sung. Số nước ngoài giữ dạng +...
const onePhone = (s) => {
  let p = s.replace(/[\s.\-()]/g, '')
  p = p.replace(/^(\+84|84(?=\d{9,10}$))0?/, '0')
  if (/^[35789]\d{8}$/.test(p)) p = `0${p}`
  return /^0\d{9,10}$/.test(p) || /^\+\d{8,15}$/.test(p) ? p : ''
}
// { value: số đầu tiên, raw: chuỗi gốc nếu có nhiều số / có ghi chú / không đọc được }
export const toPhone = (v) => {
  const s = text(v)
  if (!s) return { value: '', raw: '' }
  const whole = onePhone(s)
  if (whole) return { value: whole, raw: '' }
  const first = (s.match(/\+?\d[\d .\-]{7,}\d/g) || []).map(onePhone).find(Boolean) || ''
  return { value: first, raw: s }
}

export const toEmail = (v) => {
  const s = text(v).replace(/\s*@\s*/g, '@')
  if (!s) return { value: '', raw: '' }
  const found = s.split(/[;,\s/]+/).filter((e) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e))
  const value = (found[0] || '').toLowerCase()
  return { value, raw: value && value === s.toLowerCase() ? '' : s }
}

const toIdNo = (v) => {
  const s = text(v).replace(/\s/g, '').toUpperCase()
  if (!s) return { value: '', raw: '' }
  return /^(\d{9}|\d{12}|[A-Z]{1,2}\d{6,8})$/.test(s) ? { value: s, raw: '' } : { value: '', raw: text(v) }
}

// Tên chứng chỉ trong file -> giá trị ô Certificate Type (ENGLISH_TEST_OPTIONS). iPT = VEPT.
const TESTS = { ielts: 'IELTS', pte: 'PTE', 'toefl ibt': 'TOEFL_IBT', 'aptis esol': 'Aptis_BC', ipt: 'VEPT', vept: 'VEPT' }
export const toEnglish = (v) => {
  const s = text(v)
  if (!s) return { test: '', level: '', raw: '' }
  const m = s.match(/^(IELTS|PTE|TOEFL iBT|Aptis ESOL|iPT|VEPT)\s*(\d+(\.\d+)?)$/i)
  if (!m) return { test: '', level: '', raw: s }
  const test = TESTS[m[1].toLowerCase()]
  const n = Number(m[2])
  return { test, level: test === 'IELTS' ? n.toFixed(1) : String(n), raw: '' }
}

// '(L:5.5 S:4.0 R:3.5 W:5.0 )' -> { SubBandL, SubBandS, SubBandR, SubBandW }
export const toSubBands = (v) => {
  const s = text(v)
  const out = {}
  for (const m of s.matchAll(/([LSRW])"?\s*:\s*(\d+(?:\.\d+)?)/gi)) {
    if (Number(m[2]) <= 1000) out[`SubBand${m[1].toUpperCase()}`] = Number(m[2])
  }
  return { bands: out, raw: s && Object.keys(out).length < 4 ? s : '' }
}

const put = (obj, key, value) => { if (value !== '' && value !== undefined && value !== null) obj[key] = value }

// row = { mssv, lastName, ... } (khóa theo EAP_COLUMNS), today = 'YYYY-MM-DD'
export const toEapStudent = (row, today) => {
  const year = Number(today.slice(0, 4))
  const profile = {}
  const eng = {}
  const extra = {}

  const name = text(row.fullName) || [text(row.lastName), text(row.firstName)].filter(Boolean).join(' ')
  put(profile, 'FullName', name)
  put(profile, 'PRG', text(row.program))
  const sex = text(row.sex).toLowerCase()
  put(profile, 'Gender', sex === 'male' ? 'Male' : sex === 'female' ? 'Female' : '')

  const dob = toDate(row.dob, 1950, year - 12)
  put(profile, 'DOB', dob)
  if (!dob) put(extra, 'DOBRaw', text(row.dob))

  const id = toIdNo(row.idNo)
  put(profile, 'IDNo', id.value)
  put(extra, 'IDNoRaw', id.raw)

  const phone = toPhone(row.phone)
  put(profile, 'PhoneNo', phone.value)
  put(extra, 'PhoneRaw', phone.raw)
  const parent = toPhone(row.parentPhone)
  put(profile, 'EmergencyCtc', parent.value)
  put(extra, 'ParentPhoneRaw', parent.raw)

  const school = toEmail(row.schoolMail)
  put(profile, 'SchoolMail', school.value)
  put(extra, 'SchoolMailRaw', school.raw)
  const personal = toEmail(row.privateMail)
  put(profile, 'Personalmail', personal.value)
  put(extra, 'PersonalmailRaw', personal.raw)
  const parentMail = toEmail(row.parentMail)
  put(extra, 'ParentEmail', parentMail.value)
  put(extra, 'ParentEmailRaw', parentMail.raw)

  put(profile, 'GradFrom', text(row.schoolName))
  put(extra, 'HighSchoolRaw', text(row.schoolRaw))
  put(extra, 'HighSchoolProvince', text(row.schoolProvince))
  put(extra, 'PlaceOfBirth', text(row.birthPlace))
  put(extra, 'AcademicScoreType', text(row.scoreType))
  put(extra, 'AcademicScore', text(row.score))

  const testDate = toDate(row.testDate, 2000, year + 1)
  put(eng, 'EngTestDate', testDate)
  if (!testDate) put(extra, 'EngTestDateRaw', text(row.testDate))
  const overall = toEnglish(row.testScore)
  put(eng, 'EnglishTest', overall.test)
  put(eng, 'EnglishLevel', overall.level)
  put(extra, 'EnglishScoreRaw', overall.raw)
  const detail = toSubBands(row.testDetails)
  Object.assign(eng, detail.bands)
  put(extra, 'EnglishDetailsRaw', detail.raw)

  const obj = { objProfile: profile }
  if (Object.keys(eng).length) obj.objEng = eng
  if (Object.keys(extra).length) obj[EAP_IMPORT_EXTRA_KEY] = extra
  return { mssv: text(row.mssv), obj }
}

const nameKey = (s) => String(s ?? '').normalize('NFC').replace(/\s+/g, ' ').trim().toLowerCase()

// Cả file -> { students, skipped: [{ row, mssv, reason }], merged }. rows: [{ row, ...cột }]
// MSSV lặp lại trong file: gộp, ô có giá trị ở dòng dưới ghi đè dòng trên. Khác họ tên -> bỏ qua MSSV đó.
export const buildEapStudents = (rows, today) => {
  const byMssv = new Map()
  const skipped = []
  for (const r of rows) {
    const s = toEapStudent(r, today)
    const fail = !s.mssv ? 'Missing MSSV.'
      : !isValidMssv(s.mssv) ? 'Invalid MSSV.'
        : !s.obj.objProfile.FullName ? 'Missing name.' : ''
    if (fail) { skipped.push({ row: r.row, mssv: s.mssv, reason: fail }); continue }
    if (!byMssv.has(s.mssv)) byMssv.set(s.mssv, [])
    byMssv.get(s.mssv).push({ ...s, row: r.row })
  }

  const students = []
  let merged = 0
  for (const [mssv, list] of byMssv) {
    if (new Set(list.map((s) => nameKey(s.obj.objProfile.FullName))).size > 1) {
      for (const s of list) skipped.push({ row: s.row, mssv, reason: `Same MSSV with different names (rows ${list.map((x) => x.row).join(', ')}).` })
      continue
    }
    const obj = {}
    for (const s of list) for (const [group, values] of Object.entries(s.obj)) obj[group] = { ...obj[group], ...values }
    merged += list.length - 1
    students.push({ mssv, obj })
  }
  skipped.sort((a, b) => a.row - b.row)
  return { students, skipped, merged }
}
