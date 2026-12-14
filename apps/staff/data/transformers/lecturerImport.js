// Hàm THUẦN: một dòng bảng MBA_Lecturer (SQL cũ) -> dữ liệu hồ sơ giảng viên như khi nhập ở Setting > Lecturer Profile.
// Không đụng Vue / Supabase; dùng ở server (import có đuôi .js vì Node không tự thêm).
//
// Cột MBA_Lecturer: RecID, Lecturer, objLecturer (JSON), Contracts (JSON mảng), Docs (JSON), GDoc, LstUser, iStatus,
// BankAcct, TaxNo, PIT, Ten, BankName, IDNo.  Không dùng: RecID, LstUser, Ten.
//
// Ánh xạ:
//   Lecturer                      -> FullName
//   objLecturer.email             -> Email (khóa của tbl_lecturer)
//   objLecturer.HDegree           -> HighestDegree
//   objLecturer.DOB/PhoneNo/Nationality/Major/DOI -> cùng tên trong obj_json
//   cột IDNo, TaxNo, PIT, BankAcct, BankName (ưu tiên cột, thiếu thì lấy trong objLecturer; BankName cột đã gồm chi nhánh)
//                                 -> IDNo, TaxNo, PITRate, BankAccount, BankName
//   Contracts (hợp đồng mới nhất: ContractEnd lớn nhất) -> Type, ContractNo, ContractStart, ContractEnd, PaymentTerm (PmtTerm),
//                                 SocialInsurance (Insurance)
//   Contracts (TẤT CẢ hợp đồng, giữ nguyên từng khóa kể cả Appendix) -> obj_json.Contracts
//   Docs (checklist hồ sơ, { "Resume": true, ... })                  -> obj_json.Docs (giá trị phải là true/false)
//   GDoc                          -> obj_json.GDoc
//   iStatus = 1                   -> bỏ qua (giảng viên đã xóa ở hệ thống cũ)
// Không có chỗ lưu trong form hiện tại nên bị bỏ: POI, Addr, Khongdau, BankBranch riêng lẻ.
import {
  DEGREES, PIT_RATES, LECTURER_TYPES, LECTURER_JSON_FIELDS, LECTURER_TEXT_MAX,
} from '../schemas/lecturerSchema.js'
import { normalizeEmail, isValidEmail } from './lecturerTransformer.js'
import { sanitizeContracts, normalizeDocs } from './lecturerExtras.js'

// Cột bắt buộc có trong dòng tiêu đề của file
export const LEGACY_REQUIRED_COLUMNS = ['Lecturer', 'objLecturer']

const fail = (message) => {
  const e = new Error(message)
  e.rowError = true
  return e
}

// Giá trị ô -> chuỗi gọn hoặc null (rỗng / chỉ khoảng trắng)
const text = (v) => {
  if (v === null || v === undefined) return null
  const t = String(v).trim()
  return t === '' ? null : t
}

// Giá trị ô có thể đã là object/mảng (file JSON) hoặc là chuỗi JSON (xuất từ SQL)
const parseJson = (v, label, kind) => {
  const t = typeof v === 'string' ? v.trim() : v
  if (t === null || t === undefined || t === '') return kind === 'array' ? [] : {}
  let value = t
  if (typeof t === 'string') {
    try {
      value = JSON.parse(t)
    } catch {
      throw fail(`${label} is not valid JSON.`)
    }
  }
  if (kind === 'array') {
    if (Array.isArray(value)) return value.filter((x) => x && typeof x === 'object')
    if (value && typeof value === 'object') return [value]
    throw fail(`${label} must be a list.`)
  }
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw fail(`${label} must be an object.`)
  return value
}

const isRealDate = (d) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return false
  const x = new Date(`${d}T00:00:00Z`)
  return !Number.isNaN(x.getTime()) && x.toISOString().slice(0, 10) === d
}

// 'YYYY-MM-DD' (hoặc ISO có giờ, lấy phần ngày) -> 'YYYY-MM-DD'; rỗng -> null; sai -> lỗi dòng
const toDate = (v, label) => {
  const t = text(v)
  if (!t) return null
  const d = t.slice(0, 10)
  if (!isRealDate(d)) throw fail(`${label}: "${t}" is not a valid date.`)
  return d
}

// Chọn đúng giá trị trong danh sách cho phép, không phân biệt hoa thường; không khớp -> lỗi dòng
const toChoice = (v, list, label) => {
  const t = text(v)
  if (!t) return null
  const hit = list.find((x) => x.toLowerCase() === t.toLowerCase())
  if (!hit) throw fail(`${label}: "${t}" is not one of ${list.join(', ')}.`)
  return hit
}

// Hợp đồng mới nhất: ContractEnd lớn nhất, bằng nhau thì ContractStart lớn nhất, vẫn bằng thì cái đứng sau
export const pickCurrentContract = (contracts) => {
  let best = null
  for (const c of contracts) {
    const key = `${String(c.ContractEnd ?? '').slice(0, 10)}|${String(c.ContractStart ?? '').slice(0, 10)}`
    if (!best || key >= best.key) best = { key, c }
  }
  return best?.c ?? null
}

// row: object theo tên cột MBA_Lecturer.
// Trả về { skip: 'lý do' } (bỏ qua có chủ ý), hoặc { error: 'lý do' } (dữ liệu không hợp lệ), hoặc { payload }
// payload có cùng dạng thân yêu cầu của /api/lecturer/save: { email, fullName, type, highestDegree, contractStart, contractEnd, objJson }
export const mapLegacyLecturer = (row) => {
  try {
    if (text(row.iStatus) === '1') return { skip: 'Inactive in the old system (iStatus = 1).' }

    const fullName = text(row.Lecturer)?.replace(/\s+/g, ' ') ?? null
    if (!fullName) throw fail('Lecturer (full name) is empty.')

    const info = parseJson(row.objLecturer, 'objLecturer', 'object')
    const allContracts = parseJson(row.Contracts, 'Contracts', 'array')
    const contract = pickCurrentContract(allContracts)
    const contractsCheck = sanitizeContracts(allContracts)
    if (contractsCheck.error) throw fail(contractsCheck.error)
    const docsCheck = normalizeDocs(parseJson(row.Docs, 'Docs', 'object'))
    if (docsCheck.error) throw fail(docsCheck.error)

    const email = normalizeEmail(info.email ?? info.Email)
    if (!email) throw fail('Email is missing in objLecturer.')
    if (!isValidEmail(email) || email.length > 254) throw fail(`Email "${email}" is not valid.`)

    const bankName = text(row.BankName)
      ?? [text(info.BankName), text(info.BankBranch)].filter(Boolean).join(' ')
      ?? null

    let pitRate = null
    const pit = text(row.PIT) ?? text(info.PIT)
    if (pit !== null) {
      pitRate = Number(pit)
      if (!PIT_RATES.includes(pitRate)) throw fail(`PIT: "${pit}" is not one of ${PIT_RATES.join(', ')}.`)
    }

    const contractStart = toDate(contract?.ContractStart, 'ContractStart')
    const contractEnd = toDate(contract?.ContractEnd, 'ContractEnd')
    if (contractStart && contractEnd && contractEnd < contractStart) throw fail('ContractEnd is before ContractStart.')

    const source = {
      DOB: toDate(info.DOB, 'DOB'),
      PhoneNo: text(info.PhoneNo),
      IDNo: text(row.IDNo) ?? text(info.IDNo),
      DOI: toDate(info.DOI, 'DOI'),
      Nationality: text(info.Nationality),
      Major: text(info.Major),
      TaxNo: text(row.TaxNo) ?? text(info.TaxNo),
      PITRate: pitRate,
      BankAccount: text(row.BankAcct) ?? text(info.BankAcct),
      BankName: bankName || null,
      ContractNo: text(contract?.ContractNo),
      PaymentTerm: text(contract?.PmtTerm),
      SocialInsurance: text(contract?.Insurance),
      GDoc: text(row.GDoc),
      Contracts: contractsCheck.value,
      Docs: docsCheck.value,
    }
    // objJson đủ mọi khóa của schema (trường không có = null), giống toLecturerPayload ở form
    const objJson = {}
    for (const k of LECTURER_JSON_FIELDS) objJson[k] = source[k] ?? null

    const type = toChoice(contract?.Type, LECTURER_TYPES, 'Type')
    const highestDegree = toChoice(info.HDegree, DEGREES, 'HDegree')

    for (const [label, v] of [['Lecturer', fullName], ...Object.entries(objJson)]) {
      if (typeof v === 'string' && v.length > LECTURER_TEXT_MAX) throw fail(`${label} is too long (max ${LECTURER_TEXT_MAX} characters).`)
    }

    return { payload: { email, fullName, type, highestDegree, contractStart, contractEnd, objJson } }
  } catch (e) {
    if (e?.rowError) return { error: e.message }
    throw e
  }
}
