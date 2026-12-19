// Hàm THUẦN cho Pre-Offer Manager (Admission > Pre-Offer Manager): không đụng Vue / Supabase, dùng được cả ở server.
// Khai báo: data/schemas/preOffer.js. Không import file có alias (#core / ~) để server staff resolve được.
import {
  PRE_OFFER_PROFILE_KEYS, PRE_OFFER_CHECK_KEYS, PRE_OFFER_NAME_MAX, PRE_OFFER_INVITE_EMAIL_MAX, PRE_OFFER_INVITE_BATCH_MAX,
} from '../schemas/preOffer.js'

const str = (v) => String(v ?? '').replace(/\s+/g, ' ').trim()
const text = (v) => (v === null || v === undefined ? '' : String(v))
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/
const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v)

// ── Gửi link đăng ký ──

// Email người nhận link: bỏ khoảng trắng, chữ thường; trả '' nếu sai định dạng / quá dài.
export const normalizeInviteEmail = (v) => {
  const e = String(v ?? '').trim().toLowerCase()
  return e && e.length <= PRE_OFFER_INVITE_EMAIL_MAX && EMAIL_RE.test(e) ? e : ''
}

// Ô nhập nhiều email (ngăn cách bằng ; , khoảng trắng hoặc xuống dòng) -> { emails: [email hợp lệ, không trùng], invalid: [chuỗi sai định dạng] }
export const parseInviteEmails = (v) => {
  const emails = []
  const invalid = []
  for (const raw of String(v ?? '').split(/[;,\s]+/).filter(Boolean)) {
    const e = normalizeInviteEmail(raw)
    if (!e) invalid.push(raw)
    else if (!emails.includes(e)) emails.push(e)
  }
  return { emails, invalid }
}

// Địa chỉ site sinh viên từ biến môi trường STUDENT_SITE_URL -> địa chỉ gốc (https://host[:port]), hoặc '' nếu không dùng được.
// Chấp nhận: thiếu http(s):// (localhost / 127.0.0.1 -> http://, còn lại -> https://), có dấu / cuối, hoặc lỡ ghi cả đường dẫn /premba-register.
export const normalizeStudentSiteUrl = (v) => {
  let s = String(v ?? '').trim()
  if (!s) return ''
  if (!/^https?:\/\//i.test(s)) s = `${/^(localhost|127\.0\.0\.1)(:|\/|$)/i.test(s) ? 'http' : 'https'}://${s}`
  try {
    const u = new URL(s)
    if (!u.hostname) return ''
    return u.origin
  } catch {
    return ''
  }
}

// ── Danh sách ──

// Dòng của tbl_student (id, mssv, i_status, obj_json) -> dòng danh sách (chỉ các cột hiển thị, không lộ phần còn lại của obj_json).
// Email = email cá nhân (Personalmail), giống form Add Application.
export const preOfferRow = (r) => {
  const p = isObject(r?.obj_json?.objProfile) ? r.obj_json.objProfile : {}
  return {
    id: r.id,
    mssv: r.mssv,
    i_status: r.i_status,
    FullName: text(p.FullName),
    DOB: text(p.DOB),
    Gender: text(p.Gender),
    PhoneNo: text(p.PhoneNo),
    Email: text(p.Personalmail),
    IDNo: text(p.IDNo),
    PRG: text(p.PRG),
  }
}

// ── Google Drive ──

// Giá trị GDoc (objProfile.GDoc) -> link Drive mở được, hoặc null nếu không dùng được.
// GDoc có thể là link đầy đủ (chỉ nhận drive.google.com / docs.google.com, http/https) hoặc chỉ là ID thư mục.
export const driveLinkFromGDoc = (gdoc) => {
  const v = String(gdoc ?? '').trim()
  if (!v) return null
  if (/^https?:\/\//i.test(v)) {
    try {
      const host = new URL(v).hostname.toLowerCase()
      return host === 'drive.google.com' || host === 'docs.google.com' ? v : null
    } catch {
      return null
    }
  }
  return /^[A-Za-z0-9_-]{10,}$/.test(v) ? `https://drive.google.com/drive/folders/${v}` : null
}

// ── Form Edit ──

export const emptyPreOfferForm = () => ({
  mssv: '',
  fullName: '',
  dob: '',
  gender: null,
  phoneNo: '',
  email: '',
  entryDate: '',
  university: '',
  major: '',
  idNo: '',
  address: '',
  adhocDiscount: null,
  checks: Object.fromEntries(PRE_OFFER_CHECK_KEYS.map((k) => [k, false])),
})

// Dữ liệu một bản ghi (mssv + obj_json) -> form Edit. Ngày không đúng dạng YYYY-MM-DD (dữ liệu import cũ) -> ô ngày để trống;
// khi lưu ô đó không bị xóa (xem formToPreOfferObjJson).
export const preOfferToForm = (mssv, objJson) => {
  const p = isObject(objJson?.objProfile) ? objJson.objProfile : {}
  const pre = isObject(objJson?.PreMBA) ? objJson.PreMBA : {}
  const isoOrEmpty = (v) => (ISO_DATE_RE.test(text(v)) ? text(v) : '')
  const form = emptyPreOfferForm()
  Object.assign(form, {
    mssv: text(mssv),
    fullName: text(p.FullName),
    dob: isoOrEmpty(p.DOB),
    gender: p.Gender ? String(p.Gender) : null,
    phoneNo: text(p.PhoneNo),
    email: text(p.Personalmail),
    entryDate: isoOrEmpty(p.EntryDate),
    university: text(p.GradFrom),
    major: text(p.Major),
    idNo: text(p.IDNo),
    address: text(p.RegAddress),
    adhocDiscount: typeof p.AdhocDiscount === 'number' ? p.AdhocDiscount : null,
  })
  for (const k of PRE_OFFER_CHECK_KEYS) form.checks[k] = pre[k] === true
  return form
}

// Kiểm tra form, trả chuỗi lỗi (rỗng nếu hợp lệ). Server kiểm tra lại.
export const validatePreOfferForm = (f) => {
  const name = str(f.fullName)
  if (!name) return 'Please enter the Full Name.'
  if (name.length > PRE_OFFER_NAME_MAX) return 'The name is too long.'
  if (str(f.email) && !EMAIL_RE.test(str(f.email))) return 'Email is not valid.'
  const d = f.adhocDiscount
  if (d !== null && d !== undefined && String(d).trim() !== '') {
    const n = Number(d)
    if (!Number.isFinite(n) || n < 0) return 'Adhoc Discount must be a number (0 or more).'
  }
  return ''
}

// Form -> obj_json (patch) { objProfile: {...}, PreMBA: {...} }. `original` = obj_json hiện có.
//   - Ô có nội dung -> ghi. Ô trống mà dữ liệu cũ có giá trị -> null (xóa giá trị cũ; DB trộn patch vào dữ liệu cũ nên trường vắng mặt được giữ nguyên).
//   - Ô ngày trống mà dữ liệu cũ KHÔNG phải ngày chuẩn (không hiện được trong ô) -> giữ nguyên, không xóa.
//   - Checkbox: luôn ghi true/false cho 7 mã Pre-MBA của form; các mã khác của nhóm PreMBA (PoA, PoB) không đụng tới.
export const formToPreOfferObjJson = (f, original = null) => {
  const oldP = isObject(original?.objProfile) ? original.objProfile : {}
  const objProfile = {}
  const put = (key, value, { isDate = false } = {}) => {
    if (value !== '' && value !== null && value !== undefined) {
      objProfile[key] = value
      return
    }
    const old = oldP[key]
    if (old === undefined || old === null || old === '') return
    if (isDate && !ISO_DATE_RE.test(text(old))) return // ngày cũ không hiện được trong ô: giữ nguyên
    objProfile[key] = null
  }
  put('FullName', str(f.fullName))
  put('DOB', str(f.dob), { isDate: true })
  put('Gender', str(f.gender))
  put('PhoneNo', str(f.phoneNo))
  put('Personalmail', str(f.email))
  put('EntryDate', str(f.entryDate), { isDate: true })
  put('GradFrom', str(f.university))
  put('Major', str(f.major))
  put('IDNo', str(f.idNo))
  put('RegAddress', str(f.address))
  const d = f.adhocDiscount
  put('AdhocDiscount', d === null || d === undefined || String(d).trim() === '' ? null : Number(d))

  const PreMBA = Object.fromEntries(PRE_OFFER_CHECK_KEYS.map((k) => [k, f.checks?.[k] === true]))
  return { objProfile, PreMBA }
}

// Server: chỉ giữ đúng các khóa của form Edit (client có gửi thêm gì cũng bị bỏ) trước khi kiểm tra kiểu bằng sanitizeStudentPatch.
export const pickPreOfferPatch = (input) => {
  const src = isObject(input) ? input : {}
  const out = {}
  if (isObject(src.objProfile)) {
    out.objProfile = Object.fromEntries(PRE_OFFER_PROFILE_KEYS.filter((k) => k in src.objProfile).map((k) => [k, src.objProfile[k]]))
  }
  if (isObject(src.PreMBA)) {
    out.PreMBA = Object.fromEntries(PRE_OFFER_CHECK_KEYS.filter((k) => k in src.PreMBA).map((k) => [k, src.PreMBA[k]]))
  }
  return out
}
