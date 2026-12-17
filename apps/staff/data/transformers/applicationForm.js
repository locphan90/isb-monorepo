// Hàm THUẦN cho form Add Application (menu Admission): không đụng Vue / Supabase, test được độc lập.
// Khai báo form: data/schemas/applicationForm.js. Dữ liệu sinh ra đi vào repository createStudent
// (POST /api/students/create) giống hệt luồng nhập sinh viên cũ: ApplicationID = MSSV, phần còn lại = obj_json.
import { studentProfileSchema } from '../../../../packages/core/data/schemas/studentProfileSchema.js'
import { isValidMssv } from './studentJson.js'
import { quarterOfDate } from './subjectTransformer.js'
import {
  APPLICATION_DEFAULTS, APPLICATION_CHECK_COLUMNS, ENTRY_QUARTER_BACK, ENTRY_QUARTER_COUNT, FOP_OPTIONS, EXEMPTION_LIMITS,
} from '../schemas/applicationForm.js'

const str = (v) => String(v ?? '').replace(/\s+/g, ' ').trim()
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

// Quý cộng thêm `delta` quý (âm = lùi): '2026Q4' + 1 -> '2027Q1'
const shiftQuarter = (quarter, delta) => {
  const index = Number(quarter.slice(0, 4)) * 4 + (Number(quarter.slice(5, 6)) - 1) + delta
  return `${Math.floor(index / 4)}Q${(index % 4) + 1}`
}

// Các quý để chọn ở ô Entry Q, từ `today` ('YYYY-MM-DD'): lùi ENTRY_QUARTER_BACK quý, đủ ENTRY_QUARTER_COUNT quý.
// Ví dụ today = tháng 11/2026 -> 2026Q2, 2026Q3, 2026Q4, 2027Q1, ..., 2028Q1
export const entryQuarterOptions = (today) => {
  const current = quarterOfDate(today)
  return Array.from({ length: ENTRY_QUARTER_COUNT }, (_, i) => shiftQuarter(current, i - ENTRY_QUARTER_BACK))
}

// Quý mặc định của ô Entry Q: quý kế tiếp (hồ sơ đăng ký thường cho khóa sắp mở)
export const defaultEntryQuarter = (today) => shiftQuarter(quarterOfDate(today), 1)

// Key của một checkbox trong form.checks: '<nhóm>.<trường>' (vd 'preMba.PoA')
export const checkKey = (group, key) => `${group}.${key}`

// Form rỗng. Ô chưa chọn dùng null (không phải '') để nhãn của v-select nằm trong ô.
export const emptyApplicationForm = (today) => ({
  applicationId: '',
  prg: null,
  fop: null,
  moet: '',
  familyName: '',
  givenName: '',
  dob: '',
  gender: null,
  phoneNo: '',
  email: '',
  idNo: '',
  doi: '',
  entryQ: defaultEntryQuarter(today),
  university: '',
  gradCountry: '',
  gradYear: '',
  englishTest: null,
  testScore: '',
  testDate: '',
  subBandL: '',
  subBandR: '',
  subBandW: '',
  subBandS: '',
  trfNo: '',
  submissionDate: '',
  tuitionFee: APPLICATION_DEFAULTS.tuitionFee,
  adhocDiscount: APPLICATION_DEFAULTS.adhocDiscount,
  amountToAccept: APPLICATION_DEFAULTS.amountToAccept,
  adhocSchedule: false,
  checks: Object.fromEntries(
    APPLICATION_CHECK_COLUMNS.flatMap((c) => c.items.map((i) => [checkKey(c.group, i.key), false]))
  ),
})

// Số nhập tay -> số hoặc null (ô để trống). Không hợp lệ (chữ, số âm) -> NaN để validate báo lỗi.
const toAmount = (v) => {
  if (v === null || v === undefined || String(v).trim() === '') return null
  const n = Number(v)
  return Number.isFinite(n) && n >= 0 ? n : Number.NaN
}

// Họ tên đầy đủ: Family/Middle Name + Given Name (thứ tự tên Việt Nam)
export const buildFullName = (f) => [str(f.familyName), str(f.givenName)].filter(Boolean).join(' ')

// Số mục Exemption đang được tick trong form
export const exemptionCount = (f) =>
  Object.entries(f.checks ?? {}).filter(([k, v]) => k.startsWith('exemption.') && v === true).length

// Kiểm tra số mục Exemption theo nút được bấm: mode 'standard' (nút Update, tối đa 2) hoặc 'isb' (nút Update wz ISB Exemption, tối đa 4).
// Chọn dư thì trả câu thông báo cho người dùng (rỗng nếu hợp lệ).
export const validateExemptionLimit = (f, mode) => {
  const isIsb = mode === 'isb'
  const limit = isIsb ? EXEMPTION_LIMITS.isb : EXEMPTION_LIMITS.standard
  const count = exemptionCount(f)
  if (count <= limit) return ''
  const over = count - limit
  if (isIsb) return `"Update wz ISB Exemption" allows at most ${limit} exemptions, but ${count} are selected. Please deselect ${over}.`
  return `"Update" allows at most ${limit} exemptions, but ${count} are selected. Please deselect ${over}, or use "Update wz ISB Exemption" (up to ${EXEMPTION_LIMITS.isb}).`
}

// Kiểm tra form, trả về chuỗi lỗi (rỗng nếu hợp lệ). Server kiểm tra lại dữ liệu một lần nữa.
// Số mục Exemption kiểm tra riêng theo nút được bấm (validateExemptionLimit).
export const validateApplicationForm = (f) => {
  if (!str(f.applicationId)) return 'Please enter the ApplicationID.'
  if (!isValidMssv(str(f.applicationId))) {
    return 'ApplicationID may only contain letters, digits, ".", "_" and "-" (max 40 characters).'
  }
  if (!buildFullName(f)) return 'Please enter the Family/Middle Name and Given Name.'
  if (buildFullName(f).length > 240) return 'The name is too long.'
  if (str(f.email) && !EMAIL_RE.test(str(f.email))) return 'Email is not valid.'
  if (str(f.fop) && !FOP_OPTIONS.includes(str(f.fop))) return `FOP must be one of: ${FOP_OPTIONS.join(', ')}.`
  for (const [label, v] of [
    ['Tuition Fee', f.tuitionFee],
    ['Adhoc Discount', f.adhocDiscount],
    ['Amount to Accept', f.amountToAccept],
    ['Sub Band L', f.subBandL],
    ['Sub Band R', f.subBandR],
    ['Sub Band W', f.subBandW],
    ['Sub Band S', f.subBandS],
  ]) {
    if (Number.isNaN(toAmount(v))) return `${label} must be a number (0 or more).`
  }
  return ''
}

// Chỉ đưa vào object các giá trị có nội dung (bỏ '' / null / undefined) để obj_json gọn, giống nhập tay các ô cần.
// Khi SỬA (có `original`): ô đã có giá trị trong dữ liệu cũ mà nay để trống thì ghi null để xóa giá trị cũ
// (DB trộn patch vào dữ liệu cũ nên trường vắng mặt sẽ được giữ nguyên); ô chưa từng có giá trị thì không tạo khóa null.
const makePut = (original, groupPath) => (obj, key, value) => {
  if (value !== '' && value !== null && value !== undefined) {
    obj[key] = value
    return
  }
  const old = original?.[groupPath]?.[key]
  if (old !== undefined && old !== null && old !== '') obj[key] = null
}

// Form -> { mssv, objJson } đúng cấu trúc obj_json của sinh viên (nhóm / trường theo studentProfileSchema):
//   objProfile: FullName, PRG, MOET, FOP, DOB, Gender, PhoneNo, Personalmail, IDNo, DOI, EntryQ, GradFrom (University),
//               GradCountry, GradYear, Fee (Tuition Fee), AdhocDiscount, AmountToAccept, AdhocSchedule
//   objEng    : EnglishTest, EnglishLevel (Test Score), EngTestDate, SubBandL / R / W / S (4 số riêng, truy vấn được từng điểm),
//               TRFNo, SubmissionDate
//   RegForScholarship / PreMBA / Exemption: mỗi ô tick là true/false
// Email là email cá nhân của người nộp hồ sơ (Personalmail); SchoolMail do trường cấp sau, không điền ở đây.
// `original` (obj_json hiện có, chỉ khi SỬA hồ sơ): xem makePut ở trên.
export const applicationToStudent = (f, original = null) => {
  const objProfile = {}
  const putP = makePut(original, 'objProfile')
  putP(objProfile, 'FullName', buildFullName(f))
  putP(objProfile, 'PRG', str(f.prg))
  putP(objProfile, 'MOET', str(f.moet))
  putP(objProfile, 'FOP', str(f.fop))
  putP(objProfile, 'DOB', str(f.dob))
  putP(objProfile, 'Gender', str(f.gender))
  putP(objProfile, 'PhoneNo', str(f.phoneNo))
  putP(objProfile, 'Personalmail', str(f.email))
  putP(objProfile, 'IDNo', str(f.idNo))
  putP(objProfile, 'DOI', str(f.doi))
  putP(objProfile, 'EntryQ', str(f.entryQ))
  putP(objProfile, 'GradFrom', str(f.university))
  putP(objProfile, 'GradCountry', str(f.gradCountry))
  putP(objProfile, 'GradYear', str(f.gradYear))
  putP(objProfile, 'Fee', toAmount(f.tuitionFee))
  putP(objProfile, 'AdhocDiscount', toAmount(f.adhocDiscount))
  putP(objProfile, 'AmountToAccept', toAmount(f.amountToAccept))
  objProfile.AdhocSchedule = f.adhocSchedule === true

  const objEng = {}
  const putE = makePut(original, 'objEng')
  putE(objEng, 'EnglishTest', str(f.englishTest))
  putE(objEng, 'EnglishLevel', str(f.testScore))
  putE(objEng, 'EngTestDate', str(f.testDate))
  putE(objEng, 'SubBandL', toAmount(f.subBandL))
  putE(objEng, 'SubBandR', toAmount(f.subBandR))
  putE(objEng, 'SubBandW', toAmount(f.subBandW))
  putE(objEng, 'SubBandS', toAmount(f.subBandS))
  putE(objEng, 'TRFNo', str(f.trfNo))
  putE(objEng, 'SubmissionDate', str(f.submissionDate))

  const objJson = { objProfile }
  if (Object.keys(objEng).length) objJson.objEng = objEng

  // Checkbox: ghi vào đúng nhóm theo jsonPath / jsonKey của schema (vd ISB Alumni nằm trong RegForScholarship['ISB Alumni'])
  for (const col of APPLICATION_CHECK_COLUMNS) {
    const group = studentProfileSchema.groups.find((g) => g.key === col.group)
    if (!group) continue
    const part = {}
    for (const item of col.items) {
      const field = group.fields.find((x) => x.key === item.key)
      if (!field) continue
      part[field.jsonKey] = f.checks?.[checkKey(col.group, item.key)] === true
    }
    objJson[group.groupJsonPath] = part
  }

  return { mssv: str(f.applicationId), objJson }
}

// Tách họ tên đầy đủ thành "Family/Middle Name" + "Given Name" theo thứ tự tên Việt Nam: từ cuối là tên (Given Name),
// phần còn lại là họ và tên đệm. Dùng khi mở lại hồ sơ để sửa và khi in thư (Dear <Given Name>). Một từ duy nhất -> chỉ có Given Name.
export const splitFullName = (fullName) => {
  const words = str(fullName).split(' ').filter(Boolean)
  if (!words.length) return { familyName: '', givenName: '' }
  return { familyName: words.slice(0, -1).join(' '), givenName: words[words.length - 1] }
}

const num = (v) => (v === null || v === undefined || v === '' ? '' : v)
const text = (v) => (v === null || v === undefined ? '' : String(v))

// Dữ liệu một hồ sơ (mssv + obj_json) -> form Edit Application. Ngược lại với applicationToStudent.
// Ô trống -> '' (select chưa chọn -> null) giống emptyApplicationForm.
export const studentToApplication = (mssv, objJson, today) => {
  const p = objJson?.objProfile ?? {}
  const e = objJson?.objEng ?? {}
  const form = emptyApplicationForm(today)
  const { familyName, givenName } = splitFullName(p.FullName)

  Object.assign(form, {
    applicationId: text(mssv),
    prg: p.PRG ? String(p.PRG) : null,
    moet: text(p.MOET),
    fop: p.FOP ? String(p.FOP) : null,
    familyName,
    givenName,
    dob: text(p.DOB),
    gender: p.Gender ? String(p.Gender) : null,
    phoneNo: text(p.PhoneNo),
    email: text(p.Personalmail),
    idNo: text(p.IDNo),
    doi: text(p.DOI),
    entryQ: p.EntryQ ? String(p.EntryQ) : null,
    university: text(p.GradFrom),
    gradCountry: text(p.GradCountry),
    gradYear: text(p.GradYear),
    englishTest: e.EnglishTest ? String(e.EnglishTest) : null,
    testScore: text(e.EnglishLevel),
    testDate: text(e.EngTestDate),
    subBandL: num(e.SubBandL),
    subBandR: num(e.SubBandR),
    subBandW: num(e.SubBandW),
    subBandS: num(e.SubBandS),
    trfNo: text(e.TRFNo),
    submissionDate: text(e.SubmissionDate),
    tuitionFee: num(p.Fee),
    adhocDiscount: num(p.AdhocDiscount) === '' ? 0 : p.AdhocDiscount,
    amountToAccept: num(p.AmountToAccept),
    adhocSchedule: p.AdhocSchedule === true,
  })

  for (const col of APPLICATION_CHECK_COLUMNS) {
    const group = studentProfileSchema.groups.find((g) => g.key === col.group)
    for (const item of col.items) {
      const field = group?.fields.find((x) => x.key === item.key)
      form.checks[checkKey(col.group, item.key)] = !!field && objJson?.[group.groupJsonPath]?.[field.jsonKey] === true
    }
  }
  return form
}

// Server kiểm tra lại dữ liệu hồ sơ (create và update). `patch` = phần obj_json được ghi (đã qua sanitizeStudentPatch);
// `current` = obj_json hiện có (chỉ khi sửa). Trả về chuỗi lỗi (rỗng nếu hợp lệ).
//   - FOP phải thuộc FOP_OPTIONS (khi có trong patch; null = xóa).
//   - Exemption: tối đa EXEMPTION_LIMITS.isb mục được tick. Chỉ kiểm tra khi patch có nhóm Exemption (hồ sơ cũ đã nhiều hơn mà người dùng
//     không đụng tới nhóm này thì vẫn lưu được). Server không biết nút nào được bấm nên chỉ chặn ở mức tối đa; mức 2 của nút Update do giao diện kiểm tra.
export const validateApplicationPatch = (patch, current = null) => {
  const fop = patch?.objProfile?.FOP
  if (fop !== undefined && fop !== null && !FOP_OPTIONS.includes(fop)) return `FOP must be one of: ${FOP_OPTIONS.join(', ')}.`
  if (patch?.Exemption && typeof patch.Exemption === 'object') {
    const merged = { ...(current?.Exemption ?? {}), ...patch.Exemption }
    const count = Object.values(merged).filter((v) => v === true).length
    if (count > EXEMPTION_LIMITS.isb) return `Exemption: at most ${EXEMPTION_LIMITS.isb} courses can be selected.`
  }
  return ''
}

