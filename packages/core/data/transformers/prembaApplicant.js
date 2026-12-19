// Hàm THUẦN cho form đăng ký PRE-MBA của người đăng ký: không đụng Vue / Supabase, dùng được ở trình duyệt và server.
// Khai báo: data/schemas/prembaApplicant.js. Import bằng đường dẫn tương đối + đuôi .js để server resolve được.
import {
  PREMBA_APPLICANT_FIELDS, PREMBA_NAME_MAX, PREMBA_TEXT_MAX,
} from '../schemas/prembaApplicant.js'

const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v)
const text = (v) => (v === null || v === undefined ? '' : String(v))
// Gộp khoảng trắng thừa, bỏ khoảng trắng hai đầu (giống DB)
const clean = (v) => text(v).replace(/\s+/g, ' ').trim()
const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/

// Ngày thật theo lịch ('2023-02-30' không hợp lệ)
const isRealDate = (v) => {
  if (!ISO_DATE_RE.test(v)) return false
  const d = new Date(`${v}T00:00:00Z`)
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v
}

// Các trường người đăng ký ĐƯỢC GỬI LÊN (không gồm trường chỉ đọc như Email)
const SUBMIT_FIELDS = PREMBA_APPLICANT_FIELDS.filter((f) => !f.readOnly)

export const emptyApplicantForm = () => Object.fromEntries(PREMBA_APPLICANT_FIELDS.map((f) => [f.key, f.type === 'select' ? null : '']))

// objProfile trả về từ server -> form. Ngày không đúng dạng YYYY-MM-DD (dữ liệu cũ) -> ô ngày để trống.
export const applicantToForm = (profile) => {
  const p = isObject(profile) ? profile : {}
  const form = emptyApplicantForm()
  for (const f of PREMBA_APPLICANT_FIELDS) {
    const v = p[f.jsonKey]
    if (v === undefined || v === null) continue
    if (f.type === 'date') form[f.key] = ISO_DATE_RE.test(text(v)) ? text(v) : ''
    else if (f.type === 'select') form[f.key] = f.options.includes(text(v)) ? text(v) : null
    else form[f.key] = text(v)
  }
  return form
}

// Kiểm tra form, trả { [key]: 'câu lỗi' } (rỗng nếu hợp lệ). Server và DB kiểm tra lại.
export const validateApplicantForm = (form) => {
  const errors = {}
  for (const f of SUBMIT_FIELDS) {
    const v = clean(form?.[f.key])
    if (f.required && !v) errors[f.key] = `Please enter the ${f.label}.`
    else if (v.length > (f.key === 'fullName' ? PREMBA_NAME_MAX : PREMBA_TEXT_MAX)) errors[f.key] = `${f.label} is too long.`
    else if (f.type === 'date' && v && !isRealDate(v)) errors[f.key] = `${f.label} is not a valid date.`
    else if (f.type === 'select' && v && !f.options.includes(v)) errors[f.key] = `${f.label} is not valid.`
  }
  return errors
}

// Form -> { [jsonKey]: 'chuỗi' } gửi lên server. Ô trống gửi '' (DB hiểu là xóa giá trị cũ).
export const formToApplicantPayload = (form) =>
  Object.fromEntries(SUBMIT_FIELDS.map((f) => [f.jsonKey, clean(form?.[f.key])]))

// SERVER: chỉ giữ đúng các khóa của form (client gửi thêm gì cũng bị bỏ), giá trị không phải chuỗi / null thì giữ nguyên để DB từ chối.
export const pickApplicantProfile = (input) => {
  const src = isObject(input) ? input : {}
  return Object.fromEntries(SUBMIT_FIELDS.filter((f) => f.jsonKey in src).map((f) => [f.jsonKey, src[f.jsonKey]]))
}

// SERVER: kiểm tra payload đã lọc (cùng luật với validateApplicantForm). Trả chuỗi lỗi (rỗng nếu hợp lệ).
export const validateApplicantPayload = (payload) => {
  const form = {}
  for (const f of SUBMIT_FIELDS) {
    const v = payload?.[f.jsonKey]
    if (v !== undefined && v !== null && typeof v !== 'string') return `${f.label} is not valid.`
    form[f.key] = v ?? ''
  }
  const errors = validateApplicantForm(form)
  return Object.values(errors)[0] ?? ''
}
