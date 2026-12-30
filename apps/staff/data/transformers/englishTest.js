// Update English Test (Student Advisor): hàm thuần dùng ở cả trình duyệt và server
import { ENGLISH_TEST_OPTIONS } from '../schemas/applicationForm.js'
import { toHistory } from './eapStudentImport.js'
import { isDate } from './subjectTransformer.js'

export const BANDS = ['L', 'R', 'W', 'S']
export const ENGLISH_FIELDS = ['EnglishTest', 'EnglishLevel', 'EngTestDate', ...BANDS.map((b) => `SubBand${b}`), 'TRFNo']
const str = (v) => String(v ?? '').trim()

const TESTS = { IELTS: 'IELTS', 'TOEFL IBT': 'TOEFL_IBT', 'TOEFL PBT': 'TOEFL_PBT', PTE: 'PTE', PEIC: 'PEIC', 'APTIS BC': 'Aptis_BC', VSTEP: 'VSTEP', VEPT: 'VEPT' }
const SKILLS = { L: /listening/i, R: /reading/i, W: /writing/i, S: /speaking/i }

// Kết quả đọc chứng chỉ (GEMINI_SCHEMA) -> các trường objEng
export const toEngFields = (x) => {
  const out = {
    EnglishTest: TESTS[str(x?.test_name).toUpperCase()] || '',
    EnglishLevel: str(x?.overall_score),
    EngTestDate: isDate(str(x?.test_date)) ? str(x.test_date) : '',
    TRFNo: str(x?.certificate_number),
  }
  for (const b of BANDS) {
    const score = str((x?.sections || []).find((s) => SKILLS[b].test(s?.name))?.score)
    out[`SubBand${b}`] = score !== '' && Number.isFinite(Number(score)) ? Number(score) : ''
  }
  return out
}

// Chứng chỉ in tên không dấu, thứ tự họ / tên có thể khác -> bỏ dấu và so theo tập các từ
const nameKey = (s) => str(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[đĐ]/g, 'd')
  .toLowerCase().split(/[^a-z]+/).filter(Boolean).sort().join(' ')
export const sameName = (a, b) => nameKey(a) !== '' && nameKey(a) === nameKey(b)

export const validateEng = (f) => {
  if (!ENGLISH_TEST_OPTIONS.includes(f?.EnglishTest)) return 'Please select the English test.'
  if (!str(f.EnglishLevel) || str(f.EnglishLevel).length > 20) return 'Please enter the test score.'
  if (str(f.EngTestDate) && !isDate(str(f.EngTestDate))) return 'Test date is not a valid date.'
  if (str(f.TRFNo).length > 60) return 'TRF No is too long.'
  for (const b of BANDS) {
    const v = f[`SubBand${b}`]
    if (str(v) !== '' && !(Number(v) >= 0 && Number(v) <= 1000)) return `Sub band ${b} must be a number.`
  }
  return ''
}

// objEng mới: giống import EAP, điểm hiện tại nằm ngay trong objEng, điểm cũ chuyển vào History
export const mergeEng = (old, f) => {
  const { History = [], ...previous } = old || {}
  const next = {}
  for (const k of ENGLISH_FIELDS) {
    if (str(f[k]) === '') continue
    next[k] = k.startsWith('SubBand') ? Number(f[k]) : str(f[k])
  }
  // Bỏ các trường của lần thi cũ, giữ các khóa khác của objEng
  const rest = { ...previous }
  for (const k of [...ENGLISH_FIELDS, 'Result']) delete rest[k]
  // Một lần thi cũ chỉ gồm các trường của lần thi (giống EAP_ATTEMPT_*_FIELDS)
  const attempt = Object.fromEntries([...ENGLISH_FIELDS.filter((k) => k !== 'TRFNo'), 'Result']
    .filter((k) => previous[k] !== undefined).map((k) => [k, previous[k]]))
  return { ...rest, ...next, History: toHistory([...(Array.isArray(History) ? History : []), attempt], next).slice(-50) }
}
