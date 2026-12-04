// Hàm THUẦN dựng dữ liệu để in từ một hồ sơ application (obj_json + mssv): Feedback và Offer. Không đụng Vue / Supabase / exceljs,
// test được độc lập. Ghi dữ liệu vào file mẫu: server/utils/applicationWorkbooks.js. Khai báo: data/schemas/applicationDocs.js.
import { studentProfileSchema } from '../../../../packages/core/data/schemas/studentProfileSchema.js'
import { splitFullName } from './applicationForm.js'
import {
  ENGLISH_MIN_SCORES, ENGLISH_EXEMPT_TESTS, ADHOC_DISCOUNT_IS_PERCENT,
  TEXT_NOT_REQUIRED, TEXT_NOT_SUBMITTED, TEXT_NONE, TEXT_NOT_APPLICABLE, TEXT_SCHOLARSHIP_APPLIED,
} from '../schemas/applicationDocs.js'

const str = (v) => String(v ?? '').replace(/\s+/g, ' ').trim()
const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v)

// Mã (key) các ô đã tick của một nhóm checkbox (vd preMba -> ['PoA', 'PoB']), theo thứ tự trong schema
const tickedKeys = (objJson, groupKey) => {
  const group = studentProfileSchema.groups.find((g) => g.key === groupKey)
  const part = objJson?.[group?.groupJsonPath]
  if (!group || !isObject(part)) return []
  return group.fields.filter((f) => part[f.jsonKey] === true).map((f) => f.key)
}

const isTicked = (objJson, groupKey, fieldKey) => tickedKeys(objJson, groupKey).includes(fieldKey)

// Chuỗi điểm -> số, không hợp lệ -> null
const toNumber = (v) => {
  if (v === null || v === undefined || String(v).trim() === '') return null
  const n = Number(String(v).replace(',', '.'))
  return Number.isFinite(n) ? n : null
}

const bandText = (v) => (v === null || v === undefined || v === '' ? '' : String(v))

// Tên không dấu, ký tự lạ -> '_' : dùng cho tên file (Offer_<ApplicationID>_<TenSV>.xlsx)
export const asciiName = (s) =>
  str(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D')
    .replace(/[^A-Za-z0-9]+/g, '_').replace(/^_+|_+$/g, '')

export const applicationFileName = (prefix, mssv, fullName) =>
  `${prefix}_${[asciiName(mssv), asciiName(fullName)].filter(Boolean).join('_')}.xlsx`

// ── Kết quả tiếng Anh ───────────────────────────────────────────────────────────────────────────
// Trả { certificate, result }: certificate = chữ hiện ở ô "English Certificate", result = Qualified / Unqualified / To be verified.
export const englishAssessment = (objEng) => {
  const e = isObject(objEng) ? objEng : {}
  const test = str(e.EnglishTest)
  if (!test) return { certificate: TEXT_NOT_SUBMITTED, result: 'Unqualified' }

  const score = str(e.EnglishLevel)
  const bands = [['L', e.SubBandL], ['R', e.SubBandR], ['W', e.SubBandW], ['S', e.SubBandS]]
    .filter(([, v]) => bandText(v) !== '')
    .map(([k, v]) => `${k} ${v}`)
  const certificate = [test, score].filter(Boolean).join(' ') + (bands.length ? ` (${bands.join(' / ')})` : '')

  if (ENGLISH_EXEMPT_TESTS.includes(test)) return { certificate, result: 'Qualified' }
  const min = ENGLISH_MIN_SCORES[test]
  if (min === undefined) return { certificate, result: 'To be verified' }
  const n = toNumber(score)
  if (n === null) return { certificate, result: 'To be verified' }
  return { certificate, result: n >= min ? 'Qualified' : 'Unqualified' }
}

// ── Feedback_Application.xlsx ───────────────────────────────────────────────────────────────────
//   Full Name / Company / University / Pre MBA / English Certificate (+ yêu cầu và kết quả theo chương trình PRG)
export const buildFeedbackModel = (mssv, objJson) => {
  const p = isObject(objJson?.objProfile) ? objJson.objProfile : {}
  const prg = str(p.PRG)
  const english = englishAssessment(objJson?.objEng)
  const preMba = tickedKeys(objJson, 'preMba')
  return {
    fileName: applicationFileName('Feedback', mssv, p.FullName),
    fullName: str(p.FullName),
    company: str(p.Company), // không có ô nhập ở form Add Application; có thì in (nhập ở nơi khác)
    university: str(p.GradFrom),
    preMba: preMba.length ? preMba.join(', ') : TEXT_NOT_REQUIRED,
    requirementTitle: `${prg ? `MBA ${prg} ` : ''}English requirement`,
    englishCertificate: english.certificate,
    englishResult: english.result,
  }
}

// ── Offer_ApplicationID_TenSV.xlsx ──────────────────────────────────────────────────────────────
// Học phí trên thư: Fee x (100 - Adhoc Discount) / 100 (làm tròn đồng). Không có Fee -> null (để trống).
export const netTuition = (fee, discount) => {
  const f = toNumber(fee)
  if (f === null) return null
  if (!ADHOC_DISCOUNT_IS_PERCENT) return Math.max(0, Math.round(f - (toNumber(discount) ?? 0)))
  const d = Math.min(Math.max(toNumber(discount) ?? 0, 0), 100)
  return Math.round((f * (100 - d)) / 100)
}

// `today` = 'YYYY-MM-DD' (ngày in thư, giờ Việt Nam)
export const buildOfferModel = (mssv, objJson, today) => {
  const p = isObject(objJson?.objProfile) ? objJson.objProfile : {}
  const prg = str(p.PRG)
  const { givenName } = splitFullName(p.FullName)
  const exempted = tickedKeys(objJson, 'exemption')
  const preMba = tickedKeys(objJson, 'preMba')
  const english = englishAssessment(objJson?.objEng)

  const scholarship = (fieldKey) => (isTicked(objJson, 'scholarship', fieldKey) ? TEXT_SCHOLARSHIP_APPLIED : TEXT_NOT_APPLICABLE)

  return {
    fileName: applicationFileName('Offer', mssv, p.FullName),
    applicationId: str(mssv),
    date: today,
    fullName: str(p.FullName),
    email: str(p.Personalmail),
    phone: str(p.PhoneNo),
    country: str(p.RegCountry), // không có ô nhập ở form Add Application; có thì in
    dear: givenName,
    programName: `${prg ? `${prg} ` : ''}Master of Business Administration`,
    dob: str(p.DOB),
    tuition: netTuition(p.Fee, p.AdhocDiscount),
    amountToAccept: toNumber(p.AmountToAccept),
    exempted: exempted.length ? exempted.join(', ') : TEXT_NONE,
    scholarship: {
      excellentGraduate: scholarship('ExcellentGraduate'),
      englishScholarship: scholarship('EnglishScholarship'),
      isbAlumni: scholarship('IsbAlumni'),
      uehAlumni: scholarship('UehAlumni'),
    },
    englishScholarshipTicked: isTicked(objJson, 'scholarship', 'EnglishScholarship'),
    preMba: preMba.length ? preMba.join(', ') : TEXT_NOT_REQUIRED,
    englishEvidence: english.certificate,
  }
}
