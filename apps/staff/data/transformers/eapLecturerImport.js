// Hàm THUẦN: chuẩn hóa dòng Excel giảng viên EAP / GUP về đúng trường hồ sơ Lecturer Profile.
// Cột không có trường tương ứng (vai trò, nhóm, giờ cam kết, giấy phép lao động, tạm trú, trường / năm tốt nghiệp,
// chứng chỉ, địa chỉ, đơn giá, giới tính, nơi cấp) KHÔNG được nhập.
import { toDate, toEmail } from './eapStudentImport.js'

export const PLACEHOLDER_DOMAIN = 'no-email.invalid' // .invalid: tên miền dành riêng, không gửi mail tới được

// Khóa = tên nội bộ, giá trị = tiêu đề cột (bỏ dấu ':' cuối, không phân biệt hoa thường). Cột email là TÙY CHỌN.
export const EAP_LECTURER_COLUMNS = {
  name: 'Họ và tên', email: 'Email', contract: 'Loại hợp đồng với EFU', dob: 'Ngày sinh', nationality: 'Quốc tịch',
  idNo: 'CCCD số', doi: 'Ngày cấp', degree: 'Học vị', major: 'Chuyên ngành', taxNo: 'Mã số thuế',
  bankAccount: 'Số tài khoản', bankName: 'Ngân hàng',
}

const EMPTY = new Set(['', 'không có', 'khong co', '#n/a', '#value!', '#ref!'])
const text = (v) => {
  const s = String(v ?? '').normalize('NFC').replace(/\s+/g, ' ').trim()
  return EMPTY.has(s.toLowerCase()) ? '' : s.slice(0, 200)
}
const lookup = (map, v) => map[text(v).toLowerCase()]

const NATIONALITIES = {
  'việt nam': 'Vietnam', vietnam: 'Vietnam', dutch: 'Netherlands', english: 'United Kingdom', australian: 'Australia',
  russia: 'Russia', americam: 'United States of America', american: 'United States of America',
}
const DEGREE_MAP = { bachelor: 'Bachelor', master: 'Master', doctor: 'Doctor', phd: 'Doctor', 'postgraduate diploma': 'PostGrad' }
// Loại hợp đồng trong file -> Type của hệ thống
const CONTRACT_TYPES = { 'khoán việc': 'Khoan viec', 'bán thời gian có đóng bhxh': 'BTG-Others', 'giảng dạy': 'Co huu' }

const BANKS = [
  [/TECHCOMBANK|^TCB$/, '(TECHCOMBANK) Kỹ thương Việt Nam'],
  [/VIETINBANK/, '(VIETINBANK) Công Thương Việt Nam'],
  [/VIETCOMBANK|^VCB$/, '(VIETCOMBANK) Ngoại thương Việt Nam'],
  [/VIET CAPITAL/, '(VIET CAPITAL BANK) Bản Việt'],
  [/SACOMBANK/, '(SACOMBANK) Sài Gòn Thương Tín'],
  [/VPBANK/, '(VPBANK) Việt Nam Thịnh Vượng'],
  [/TPBANK/, '(TPBANK) Tiên Phong'],
  [/\bOCB\b/, '(OCB) Phương Đông'],
  [/\bACB\b/, '(ACB) Á Châu'],
  [/BIDV/, '(BIDV) Đầu tư và Phát triển Việt Nam'],
  [/HSBC/, '(HSBC) Hongkong and Shanghai Bank'],
  [/\bMB\b|MBBANK/, '(MB) Quân đội'],
]
export const toBankName = (v) => {
  const s = text(v)
  return BANKS.find(([re]) => re.test(s.toUpperCase()))?.[1] ?? s
}

export const toIdNo = (v) => text(v).replace(/\s/g, '').toUpperCase()

// MST là 10 hoặc 12 chữ số (hoặc 13 với chi nhánh). Ô ghi cả MST mới và cũ -> lấy MST mới.
export const toTaxNo = (v) => {
  let s = text(v)
  const newer = s.match(/(\d[\d ]{8,}\d)\s*\(MST mới\)/i)
  if (newer) s = newer[1]
  s = s.replace(/\s/g, '')
  if (typeof v === 'number' && s.length === 11) s = `0${s}` // ô dạng số làm mất số 0 đầu của MST theo CCCD
  return /^\d{10}(\d{2,3})?$/.test(s) ? s : ''
}

export const nameSlug = (name) => text(name).normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/gi, 'd')
  .toLowerCase().replace(/[^a-z0-9]+/g, '.').replace(/^\.|\.$/g, '')

const put = (obj, key, value) => { if (value) obj[key] = value }

// row = { sheet, row, name, email, ... } -> { lecturer, warnings: [string] }
export const toEapLecturer = (r, today) => {
  const year = Number(today.slice(0, 4))
  const warnings = []
  const fullName = text(r.name)
  const email = toEmail(r.email).value
  const obj = {}
  const warnIf = (raw, value, label) => { if (text(raw) && !value) warnings.push(`${label} "${text(raw)}" was not imported.`) }

  const dob = toDate(r.dob, 1930, year - 17); put(obj, 'DOB', dob); warnIf(r.dob, dob, 'Date of birth')
  const doi = toDate(r.doi, 1990, year); put(obj, 'DOI', doi); warnIf(r.doi, doi, 'ID issue date')
  put(obj, 'IDNo', toIdNo(r.idNo))
  put(obj, 'Nationality', lookup(NATIONALITIES, r.nationality) ?? text(r.nationality))
  put(obj, 'Major', text(r.major))
  const tax = toTaxNo(r.taxNo); put(obj, 'TaxNo', tax); warnIf(r.taxNo, tax, 'Tax number')
  put(obj, 'BankAccount', text(r.bankAccount).replace(/\s/g, ''))
  if (typeof r.bankAccount === 'number') {
    warnings.push(r.bankAccount > Number.MAX_SAFE_INTEGER
      ? 'Account number is a numeric cell and too long: digits may be wrong. Format the cell as Text.'
      : 'Account number is a numeric cell: leading zeros may be lost. Please check it.')
  }
  put(obj, 'BankName', toBankName(r.bankName))
  const type = lookup(CONTRACT_TYPES, r.contract) ?? null
  warnIf(r.contract, type, 'Contract type')
  if (text(r.contract).toLowerCase().includes('bhxh')) obj.SocialInsurance = 'Yes'
  const highestDegree = lookup(DEGREE_MAP, r.degree) ?? null
  warnIf(r.degree, highestDegree, 'Degree')

  return {
    lecturer: {
      sheet: r.sheet, row: r.row, fullName, type, highestDegree, objJson: obj,
      email: email || `${nameSlug(fullName)}@${PLACEHOLDER_DOMAIN}`,
      placeholder: !email,
    },
    warnings,
  }
}

// -> { lecturers, skipped: [{ sheet, row, name, reason }], warnings: [...] }
export const buildEapLecturers = (rows, today) => {
  const items = rows.map((r) => toEapLecturer(r, today))
  const count = (key) => {
    const m = new Map()
    for (const { lecturer: l } of items) { const k = key(l); if (k) m.set(k, (m.get(k) || 0) + 1) }
    return m
  }
  const ids = count((l) => l.objJson.IDNo)
  const names = count((l) => nameSlug(l.fullName))
  const emails = count((l) => (l.placeholder ? '' : l.email))

  const lecturers = []
  const skipped = []
  const warnings = []
  for (const { lecturer: l, warnings: w } of items) {
    const where = { sheet: l.sheet, row: l.row, name: l.fullName }
    const reason = !nameSlug(l.fullName) ? 'Missing name.'
      : ids.get(l.objJson.IDNo) > 1 ? `ID number ${l.objJson.IDNo} is used on more than one row.`
        : names.get(nameSlug(l.fullName)) > 1 ? 'The same name is on more than one row.'
          : emails.get(l.email) > 1 ? 'The same email is on more than one row.' : ''
    if (reason) { skipped.push({ ...where, reason }); continue }
    lecturers.push(l)
    for (const reasonText of w) warnings.push({ ...where, reason: reasonText })
  }
  return { lecturers, skipped, warnings }
}
