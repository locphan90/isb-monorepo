// Import / cập nhật một lô sinh viên EAP (System > Test > Import EAP Student). body: { students: [{ mssv, status, obj }] }
// Cần quyền menu Test và user phải có domain EAP. Domain luôn ghi là EAP (không nhận từ trình duyệt).
import { sanitizeStudentPatch, isValidMssv } from '~/data/transformers/studentJson'
import {
  EAP_DOMAIN, EAP_IMPORT_MENU_KEY, EAP_IMPORT_BATCH, EAP_IMPORT_EXTRA_KEY, EAP_EXTRA_FIELDS,
  EAP_STATUS_VALUES, EAP_ATTEMPT_TEXT_FIELDS, EAP_ATTEMPT_NUMBER_FIELDS, EAP_HISTORY_MAX,
} from '~/data/schemas/eapStudentImport'

const cleanExtra = (input) => {
  const out = {}
  for (const k of EAP_EXTRA_FIELDS) {
    const v = input?.[k]
    if (typeof v === 'string' && v) out[k] = v.slice(0, 500)
  }
  return out
}

// Lịch sử thi: chỉ nhận đúng các khóa và kiểu đã khai
const cleanHistory = (list) => (Array.isArray(list) ? list.slice(-EAP_HISTORY_MAX) : []).map((a) => {
  const out = {}
  for (const k of EAP_ATTEMPT_TEXT_FIELDS) if (typeof a?.[k] === 'string' && a[k]) out[k] = a[k].slice(0, 40)
  for (const k of EAP_ATTEMPT_NUMBER_FIELDS) if (Number.isFinite(a?.[k]) && a[k] >= 0 && a[k] <= 1000) out[k] = a[k]
  return out
}).filter((a) => a.EnglishTest)

export default defineEventHandler(async (event) => {
  const { email } = await requireAdminAccess(event, EAP_IMPORT_MENU_KEY)
  await resolveSubjectDomain(event, email, EAP_DOMAIN)

  const body = (await readBody(event)) || {}
  const list = body.students
  if (!Array.isArray(list) || !list.length || list.length > EAP_IMPORT_BATCH) throwInvalid('Invalid student list.')

  const rows = []
  const skipped = []
  const seen = new Set()
  for (const item of list) {
    const mssv = String(item?.mssv ?? '').trim()
    if (!isValidMssv(mssv) || seen.has(mssv)) {
      skipped.push({ mssv, reason: 'Invalid or repeated MSSV.' })
      continue
    }
    if (!EAP_STATUS_VALUES.includes(item.status)) {
      skipped.push({ mssv, reason: 'Invalid status.' })
      continue
    }
    seen.add(mssv)
    try {
      const { History, ...eng } = item.obj?.objEng ?? {}
      const input = item.obj?.objEng ? { ...item.obj, objEng: eng } : item.obj ?? {}
      const obj = sanitizeStudentPatch(input, ['objProfile', 'objEng'])
      if (obj.objEng) obj.objEng.History = cleanHistory(History)
      const extra = cleanExtra(item.obj?.[EAP_IMPORT_EXTRA_KEY])
      if (Object.keys(extra).length) obj[EAP_IMPORT_EXTRA_KEY] = extra
      rows.push({ mssv, status: item.status, obj })
    } catch (e) {
      if (!e?.invalid) throw e
      skipped.push({ mssv, reason: e.message })
    }
  }

  const r = await rpcOrThrow(event, 'import_eap_students', { p_rows: rows, p_user: email })
  return { created: r.created, updated: r.updated, unchanged: r.unchanged, skipped: [...skipped, ...r.skipped] }
})
