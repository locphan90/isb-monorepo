// Hàm THUẦN: chuẩn hóa dòng Excel EAP thành { mssv, obj } đúng nhóm/trường của studentProfileSchema.
// Dữ liệu không có trường chính thức, hoặc không đọc được, nằm riêng trong obj.ImportExtra.
import { statusGroup, STATUS_GROUP } from '../schemas/studentStatus.js'
import { EAP_IMPORT_EXTRA_KEY, EAP_STATUS, EAP_STATUS_DETAIL } from '../schemas/eapStudentImport.js'

// Status khi file để trống cột Status
const NO_STATUS = '0-DELETED'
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

// Cột Placement Test Details chứa nhiều lần thi: 'iPT-31/08/2024: A:Yes - L:22 S:20 R:43 W:34 Score:30 - Result: 50 iPT-...'
const ATTEMPT_HEAD = /(Aptis ESOL|Offline PT|VEPT|iPT|PT)-(\d{1,2}\/\d{1,2}\/\d{4}):/gi
export const toPlacementAttempts = (v, maxYear) => {
  const s = text(v) && String(v).replace(/\s+/g, ' ')
  if (!s) return []
  const heads = [...s.matchAll(ATTEMPT_HEAD)]
  return heads.map((h, i) => {
    const body = s.slice(h.index + h[0].length, heads[i + 1]?.index ?? s.length)
    const num = (label) => {
      const m = body.match(new RegExp(`\\b${label}:\\s*(\\d+(?:\\.\\d+)?)`))
      return m && Number(m[1]) <= 1000 ? Number(m[1]) : undefined
    }
    const a = {}
    put(a, 'EnglishTest', TESTS[h[1].toLowerCase()] ?? h[1])
    put(a, 'EnglishLevel', num('Score') === undefined ? '' : String(num('Score')))
    put(a, 'EngTestDate', toDate(h[2], 2000, maxYear))
    for (const k of ['L', 'R', 'W', 'S']) put(a, `SubBand${k}`, num(k))
    put(a, 'Result', body.match(/Result:\s*(\d+\+?)/)?.[1] ?? '')
    return a
  }).filter((a) => a.EnglishLevel || a.SubBandL !== undefined) // bỏ lượt đăng ký chưa có điểm
}

// Khóa nhận biết một lần thi: loại chứng chỉ + ngày (không có ngày thì dùng điểm)
const attemptKey = (a) => `${a.EnglishTest}|${a.EngTestDate || a.EnglishLevel || ''}`
// Bỏ lượt trùng hệt, xếp theo ngày (cũ -> mới)
const sortAttempts = (list) => [...new Map(list.map((a) => [`${attemptKey(a)}|${a.EnglishLevel || ''}`, a])).values()]
  .sort((a, b) => String(a.EngTestDate || '').localeCompare(String(b.EngTestDate || '')))

// History chỉ chứa các lần thi KHÁC điểm hiện tại (điểm hiện tại đã nằm ngay trong objEng)
export const toHistory = (attempts, current) => sortAttempts(attempts.filter((a) => a?.EnglishTest
  && !(attemptKey(a) === attemptKey(current) && a.EnglishLevel === current.EnglishLevel)))

// row = { mssv, fullName, ... } (khóa theo EAP_COLUMNS), today = 'YYYY-MM-DD'
// Status của một dòng: 'Status 1' trước, không có thì 'Status'. null = có chữ nhưng không hiểu được
const statusCell = (v) => {
  const s = String(v ?? '').trim().toLowerCase()
  return s === '#n/a' ? '' : s
}
const toStatus = (row) => {
  const detail = statusCell(row.statusDetail)
  if (detail) return EAP_STATUS_DETAIL[detail] ?? null
  const coarse = statusCell(row.status)
  return coarse ? EAP_STATUS[coarse] ?? null : NO_STATUS
}

// -> { mssv, status (null = Status không hiểu được), obj }
export const toEapStudent = (row, today) => {
  const year = Number(today.slice(0, 4))
  const profile = {}
  const extra = {}

  put(profile, 'FullName', text(row.fullName))
  put(profile, 'PRG', text(row.program))
  const sex = text(row.sex).toLowerCase()
  put(profile, 'Gender', sex === 'male' ? 'Male' : sex === 'female' ? 'Female' : '')

  const intake = toDate(row.intake, 2000, year + 2)
  put(profile, 'EntryDate', intake)
  if (!intake) put(extra, 'EntryDateRaw', text(row.intake))
  const dob = toDate(row.dob, 1950, year - 12)
  put(profile, 'DOB', dob)
  if (!dob) put(extra, 'DOBRaw', text(row.dob))

  const id = toIdNo(row.idNo)
  put(profile, 'IDNo', id.value)
  put(extra, 'IDNoRaw', id.raw)
  const phone = toPhone(row.phone)
  put(profile, 'PhoneNo', phone.value)
  put(extra, 'PhoneRaw', phone.raw)

  const school = toEmail(row.schoolMail)
  put(profile, 'SchoolMail', school.value)
  put(extra, 'SchoolMailRaw', school.raw)
  const personal = toEmail(row.privateMail)
  put(profile, 'Personalmail', personal.value)
  put(extra, 'PersonalmailRaw', personal.raw)

  // Liên hệ phụ huynh: nối SĐT và email vào EmergencyCtc
  const parentPhone = toPhone(row.parentPhone)
  const parentMail = toEmail(row.parentMail)
  put(profile, 'EmergencyCtc', [parentPhone.value, parentMail.value].filter(Boolean).join('; '))
  put(extra, 'ParentPhoneRaw', parentPhone.raw)
  put(extra, 'ParentEmailRaw', parentMail.raw)

  // 'HCM - Quận 3 - THPT Marie Curie' -> tên trường là đoạn cuối
  const highSchool = text(row.schoolRaw)
  put(profile, 'GradFrom', highSchool.split(' - ').pop())
  put(extra, 'HighSchoolRaw', highSchool)

  put(extra, 'PlaceOfBirth', text(row.birthPlace))
  put(extra, 'Cohort', text(row.cohort))
  put(extra, 'AcademicScoreType', text(row.scoreType))
  put(extra, 'AcademicScore', text(row.score))
  put(extra, 'HBUEH', text(row.hbUeh))
  put(extra, 'AdmissionSource', text(row.source))
  put(extra, 'TuitionBy', text(row.tuition))
  put(extra, 'Offer', text(row.offer))

  // Lần 1: cột English Test Date / Overall Score / Details
  const first = {}
  const testDate = toDate(row.testDate, 2000, year + 1)
  if (!testDate) put(extra, 'EngTestDateRaw', text(row.testDate))
  const overall = toEnglish(row.testScore)
  put(extra, 'EnglishScoreRaw', overall.raw)
  const detail = toSubBands(row.testDetails)
  put(extra, 'EnglishDetailsRaw', detail.raw)
  if (overall.test) Object.assign(first, { EnglishTest: overall.test, EnglishLevel: overall.level }, testDate ? { EngTestDate: testDate } : {}, detail.bands)

  // Placement Test: cột Score / Date là điểm hiện tại; cột Details chứa mọi lần thi
  const attempts = toPlacementAttempts(row.placementDetails, year + 1)
  let placement = null
  const score = toEnglish(row.placementScore)
  const date = toDate(row.placementDate, 2000, year + 1)
  if (score.test) {
    const same = (a) => Number(a.EnglishLevel) === Number(score.level)
    const match = attempts.find((a) => a.EngTestDate === date && same(a))
      ?? attempts.find((a) => a.EngTestDate === date) ?? attempts.find(same)
    placement = { EnglishTest: score.test, EnglishLevel: score.level }
    put(placement, 'EngTestDate', date || match?.EngTestDate)
    for (const k of ['SubBandL', 'SubBandR', 'SubBandW', 'SubBandS', 'Result']) put(placement, k, match?.[k])
    // lượt trong Details trùng với điểm hiện tại chỉ giữ một bản
    const at = match ? attempts.indexOf(match) : -1
    if (at >= 0) attempts.splice(at, 1)
  } else put(extra, 'PlacementScoreRaw', score.raw)
  if (!date) put(extra, 'PlacementDateRaw', text(row.placementDate))
  if (!attempts.length && !placement) put(extra, 'PlacementDetailsRaw', text(row.placementDetails))

  const current = placement ?? (first.EnglishTest ? first : sortAttempts(attempts.filter((a) => a.EnglishTest)).at(-1))

  const status = toStatus(row)

  const obj = { objProfile: profile }
  if (current) {
    const { Result, ...flat } = current
    obj.objEng = { ...flat, History: toHistory([first, ...attempts], current) }
  }
  if (Object.keys(extra).length) obj[EAP_IMPORT_EXTRA_KEY] = extra
  return { mssv: text(row.mssv), status, obj }
}

const nameKey = (s) => String(s ?? '').normalize('NFC').replace(/\s+/g, ' ').trim().toLowerCase()

// Gộp các dòng cùng MSSV: ô có giá trị ở dòng dưới ghi đè; lịch sử thi được cộng lại
const mergeRows = (list) => {
  const obj = {}
  let status = NO_STATUS
  const history = []
  for (const s of list) {
    // MSSV lặp lại: đã tốt nghiệp thì giữ, không thì dòng dưới ghi đè
    if (s.status !== NO_STATUS && statusGroup(status) !== STATUS_GROUP.GRAD) status = s.status
    for (const [group, values] of Object.entries(s.obj)) {
      if (group === 'objEng') {
        const { History, ...flat } = values
        // điểm hiện tại của dòng trên trở thành một lần thi cũ
        history.push(...History, ...(obj.objEng ? [obj.objEng] : []))
        obj.objEng = flat
      } else obj[group] = { ...obj[group], ...values }
    }
  }
  if (obj.objEng) obj.objEng.History = toHistory(history, obj.objEng)
  // NoStatus đánh dấu "lưu 0-DELETED vì file để trống", để lần import sau còn cập nhật được (khác với sinh viên bị xóa)
  if (status === NO_STATUS) obj[EAP_IMPORT_EXTRA_KEY] = { ...obj[EAP_IMPORT_EXTRA_KEY], NoStatus: '1' }
  return { status, obj }
}

// Cả file -> { students, skipped: [{ row, mssv, reason }], merged }. rows: [{ row, ...cột }]
// MSSV lặp lại trong file: gộp. Khác họ tên -> bỏ qua MSSV đó.
export const buildEapStudents = (rows, today) => {
  const byMssv = new Map()
  const skipped = []
  for (const r of rows) {
    const s = toEapStudent(r, today)
    const fail = !s.mssv ? 'Missing MSSV.'
      : !isValidMssv(s.mssv) ? 'Invalid MSSV.'
        : !s.obj.objProfile.FullName ? 'Missing name.'
          : s.status === null ? `Unknown status "${String(r.statusDetail || r.status).trim()}".` : ''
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
    merged += list.length - 1
    students.push({ mssv, ...mergeRows(list) })
  }
  skipped.sort((a, b) => a.row - b.row)
  return { students, skipped, merged }
}
