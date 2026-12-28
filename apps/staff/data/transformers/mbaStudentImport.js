// File xuất tbl_student của hệ thống cũ (MBA) -> bản ghi theo studentProfileSchema. Chỉ khai báo + hàm thuần, chạy trên server.
// Cột không nằm trong schema thì bỏ. Cột AdhFee chưa map (chưa rõ nghĩa).
import { studentProfileSchema } from '../../../../packages/core/data/schemas/studentProfileSchema.js'

export const MBA_IMPORT_REQUIRED_COLUMNS = ['MSSV', 'FullName', 'StdStatus', 'objProfile', 'objNhapHoc', 'Misc', 'objEng']

const STATUS_MAP = {
  'g-graduated': '4-GRAD',
  'c-onboard': '1-CURRENT',
  'c-graduating': '1-GRADUATING',
  'c-deferred': '2-DEFER',
  'd-dropped': '3-DROP',
  'p-onboard': '6-ON_BOARD',
  'p-rejected': '6-REJECTED',
  'o-prospect': '5-PROSPECT',
  'o-offered': '5-OFFERED',
  'o-accepted': '5-ACCEPTED',
  'o-onshore': '5-ACCEPTED',
  'o-rejected': '5-REJECTED',
}


const text = (v) => {
  const s = String(v ?? '').trim()
  return s === '' || s === '?' || s.toUpperCase() === 'NULL' ? '' : s
}
const first = (...values) => values.map(text).find(Boolean) ?? ''

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec']
// -> 'YYYY-MM-DD'; không đọc được hoặc là ngày giữ chỗ của hệ cũ (01-Jan-2000, năm 1945 / 2045) -> ''
export const toDate = (v) => {
  const s = text(v)
  let m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s)
  let y, mo, d
  if (m) [, y, mo, d] = m.map(Number)
  else if ((m = /^(\d{1,2})[- ]([A-Za-z]{3})[a-z]*[- ](\d{2}|\d{4})$/.exec(s))) {
    d = Number(m[1])
    mo = MONTHS.indexOf(m[2].toLowerCase()) + 1
    y = Number(m[3].length === 2 ? `20${m[3]}` : m[3])
  } else return ''
  const date = new Date(Date.UTC(y, mo - 1, d))
  if (!mo || date.getUTCMonth() !== mo - 1 || date.getUTCDate() !== d) return ''
  if (y === 1945 || y === 2045 || (y === 2000 && mo === 1 && d === 1)) return ''
  return date.toISOString().slice(0, 10)
}

const toNumber = (v) => {
  const s = text(v)
  return s !== '' && Number.isFinite(Number(s)) ? Number(s) : ''
}
const toBool = (v) => {
  const s = String(v ?? '').trim().toLowerCase()
  if (['true', '1'].includes(s)) return true
  if (['false', '0'].includes(s)) return false
  return ''
}

const parseJson = (v, column) => {
  const s = text(v)
  if (!s) return {}
  try {
    const o = JSON.parse(s)
    return o && typeof o === 'object' && !Array.isArray(o) ? o : {}
  } catch {
    throw new Error(`Column ${column} is not valid JSON.`)
  }
}

const BOOLEAN_GROUPS = studentProfileSchema.groups.filter((g) => g.fields.every((f) => f.type === 'boolean'))
const jsonKeys = (key) => studentProfileSchema.groups.find((g) => g.key === key).fields.map((f) => f.jsonKey)

// Các khóa mà import làm chủ: file để trống thì xóa giá trị đang có (giống hệ thống cũ).
// Cố ý KHÔNG có GDoc, SchoolMail, StudentID: file trống thì giữ (dữ liệu nhập thêm trên app / cần để đăng nhập).
export const MBA_MANAGED_KEYS = {
  objProfile: [
    'FullName', 'Klass', 'ApplicationID', 'PRG', 'MOET', 'Major', 'Gender', 'DOB', 'IDNo', 'DOI', 'PhoneNo', 'Personalmail',
    'RegAddress', 'RegCity', 'RegCountry', 'Company', 'Position', 'Expertise', 'EntryDate', 'EntryQ', 'GradDate', 'GradFrom',
    'GradYear', 'GradCountry', 'BankName', 'BankAcct', 'Fee', 'AmountToAccept', 'AdhocSchedule', 'FOP', 'PIC', 'Branch',
    'EmergencyCtc', 'RMK',
  ],
  objEng: ['EnglishTest', 'EnglishLevel', 'SubBand', 'EngTestDate', 'TRFNo', 'SubmissionDate'],
  ...Object.fromEntries(BOOLEAN_GROUPS.map((g) => [g.groupJsonPath, g.fields.map((f) => f.jsonKey)])),
}

export const isTestRow = (mssv, fullName) => /^(ZZ|TESE|DUPE|ARRJ|OUEA)|TEST/i.test(mssv) || /\btest/i.test(fullName)

const gdocValue = (v) => {
  const s = text(v)
  return /^(https?:\/\/(drive|docs)\.google\.com\/\S+|[A-Za-z0-9_-]{20,})$/.test(s) ? s : ''
}

const compact = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== '' && v !== null && v !== undefined))

// row = { <tên cột>: chuỗi } -> { mssv, status, obj, exclude } | { mssv, error }
export const mapLegacyMbaStudent = (row) => {
  const mssv = text(row.MSSV)
  if (!/^[A-Za-z0-9._-]{1,40}$/.test(mssv)) return { mssv, error: 'Invalid or missing MSSV.' }
  const fullName = text(row.FullName).replace(/\s+/g, ' ')
  if (isTestRow(mssv, fullName)) return { mssv, exclude: true, status: '0-DELETED', obj: {} }
  const status = STATUS_MAP[text(row.StdStatus).toLowerCase()]
  if (!status) return { mssv, error: `Unknown StdStatus "${text(row.StdStatus)}".` }

  try {
    const p = parseJson(row.objProfile, 'objProfile')
    const n = parseJson(row.objNhapHoc, 'objNhapHoc')
    const m = parseJson(row.Misc, 'Misc')
    const e = parseJson(row.objEng, 'objEng')
    const q = /^(\d{4})Q[1-4]$/.exec(text(row.Q))
    const schoolMail = first(row.S1Mail, m.SchoolMail)

    const objProfile = compact({
      FullName: fullName,
      Klass: first(n.Klass, row.Klass),
      ApplicationID: first(p.ApplicationID, row.ApplicationID),
      PRG: first(n.PRG, row.PRG),
      MOET: first(n.MOET, row.MOET),
      Major: text(m.Major),
      Gender: first(p.Gender, row.Gender),
      DOB: toDate(first(p.DOB, row.DOB)),
      IDNo: text(m.IDNo),
      DOI: toDate(m.DOI),
      PhoneNo: first(p.PhoneNo, row.PhoneNo),
      Personalmail: first(p.Personalmail, row.Personalmail),
      SchoolMail: schoolMail.includes('@') ? schoolMail : '',
      RegAddress: text(m.RegAddress),
      RegCity: text(m.RegCity),
      RegCountry: text(m.RegCountry),
      Company: text(m.Company),
      Position: text(m.Position),
      Expertise: text(m.Expertise),
      EntryDate: toDate(first(n.EntryDate, row.EntryDate)),
      EntryQ: q && !['1945', '2045'].includes(q[1]) ? q[0] : '',
      GradDate: toDate(first(n.GradDate, row.GradDate)),
      GradFrom: text(m.GradFrom),
      GradYear: text(m.GradYear),
      GradCountry: text(m.GradCountry),
      BankName: text(p.BankName),
      BankAcct: text(p.BankAcct),
      Fee: toNumber(first(n.Fee, row.Fee)),
      AmountToAccept: toNumber(m.Deposit),
      AdhocSchedule: toBool(first(n.AdhSked, row.AdhSked)),
      FOP: first(n.FOP, row.FOP),
      PIC: text(n.PIC),
      Branch: text(p.Branch),
      EmergencyCtc: text(m.EmergencyCtc),
      RMK: text(p.RMK),
      GDoc: gdocValue(row.GDoc),
    })

    // Một số dòng cũ ghi điểm bằng khóa khác (TestName / Score / Subband / TRF)
    const objEng = compact({
      EnglishTest: first(e.EnglishTest, e.TestName),
      EnglishLevel: first(e.EnglishLevel, e.Score, e.EngLevel, row.EnglishLevel),
      SubBand: first(e.SubBand, e.Subband),
      EngTestDate: toDate(e.EngTestDate),
      TRFNo: first(e.TRFNo, e.TRF),
      SubmissionDate: toDate(first(e.SubmissionDate, row.SubmissionDate)),
    })

    const obj = compact({ StudentID: text(row.StdtID) })
    if (Object.keys(objProfile).length) obj.objProfile = objProfile
    if (Object.keys(objEng).length) obj.objEng = objEng

    for (const group of BOOLEAN_GROUPS) {
      const source = parseJson(row[group.groupJsonPath], group.groupJsonPath)
      if ('natID' in source && !('NatID' in source)) source.NatID = source.natID
      const out = compact(Object.fromEntries(jsonKeys(group.key).map((k) => [k, toBool(source[k])])))
      if (Object.keys(out).length) obj[group.groupJsonPath] = out
    }
    return { mssv, status, obj, exclude: false }
  } catch (err) {
    return { mssv, error: err.message }
  }
}

