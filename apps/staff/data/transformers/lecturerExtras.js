// Hàm THUẦN kiểm tra 2 trường dạng cấu trúc của hồ sơ giảng viên nằm trong obj_json: Contracts (mảng hợp đồng) và Docs (checklist hồ sơ).
// Dùng ở server (kiểm tra dữ liệu client gửi lên) và ở hàm import MBA_Lecturer. Trả về { value } hoặc { error: 'lý do' }.
// Server (Node) import file này nên phải có đuôi .js.
import { LECTURER_CONTRACTS_MAX, LECTURER_DOCS_MAX, LECTURER_DOCS_KEY_MAX, LECTURER_JSON_MAX_CHARS } from '../schemas/lecturerSchema.js'

const isPlainObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v)

// Contracts: mảng các hợp đồng (object, giữ nguyên mọi khóa như nguồn: ContractNo, ContractStart, ContractEnd, Type, PmtTerm, Insurance, Appendix...).
// null / mảng rỗng -> null.
export const sanitizeContracts = (v) => {
  if (v === null || v === undefined) return { value: null }
  if (!Array.isArray(v)) return { error: 'Contracts must be a list.' }
  if (v.length === 0) return { value: null }
  if (v.length > LECTURER_CONTRACTS_MAX) return { error: `Contracts has too many items (max ${LECTURER_CONTRACTS_MAX}).` }
  if (!v.every(isPlainObject)) return { error: 'Each item of Contracts must be an object.' }
  let size
  try { size = JSON.stringify(v).length } catch { return { error: 'Contracts is not valid JSON.' } }
  if (size > LECTURER_JSON_MAX_CHARS) return { error: 'Contracts is too large.' }
  return { value: v }
}

// Docs: object { "Tên giấy tờ": true | false } (vd Contract, Resume, IDCard, HDegree, LLKH...). null / object rỗng -> null.
export const sanitizeDocs = (v) => {
  if (v === null || v === undefined) return { value: null }
  if (!isPlainObject(v)) return { error: 'Docs must be an object.' }
  const entries = Object.entries(v)
  if (entries.length === 0) return { value: null }
  if (entries.length > LECTURER_DOCS_MAX) return { error: `Docs has too many items (max ${LECTURER_DOCS_MAX}).` }
  const out = {}
  for (const [k, val] of entries) {
    const key = String(k).trim()
    if (!key || key.length > LECTURER_DOCS_KEY_MAX) return { error: 'Docs has an item name that is empty or too long.' }
    if (typeof val !== 'boolean') return { error: `Docs "${key}" must be true or false.` }
    out[key] = val
  }
  return { value: out }
}

// Giá trị ô của file import (có thể là true/false, "true"/"false", 1/0) -> boolean; không hiểu được -> giữ nguyên để sanitizeDocs báo lỗi
export const toDocBoolean = (v) => {
  if (typeof v === 'boolean') return v
  if (typeof v === 'number') return v === 1 ? true : v === 0 ? false : v
  if (typeof v === 'string') {
    const t = v.trim().toLowerCase()
    if (t === 'true' || t === '1') return true
    if (t === 'false' || t === '0') return false
  }
  return v
}

// Docs thô từ nguồn -> đổi giá trị của từng mục sang boolean (nếu được) rồi kiểm tra
export const normalizeDocs = (raw) =>
  sanitizeDocs(isPlainObject(raw) ? Object.fromEntries(Object.entries(raw).map(([k, v]) => [k, toDocBoolean(v)])) : raw)

// Số mục đã có / tổng số mục của Docs (cho hộp thoại Check list); Docs rỗng -> { done: 0, total: 0, items: [] }
export const docsChecklist = (docs) => {
  const items = isPlainObject(docs) ? Object.entries(docs).map(([name, ok]) => ({ name, ok: ok === true })) : []
  return { done: items.filter((i) => i.ok).length, total: items.length, items }
}
