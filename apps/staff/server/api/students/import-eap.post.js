// Import / cập nhật một lô sinh viên EAP (System > Test > Import EAP Student). body: { students: [{ mssv, obj }] }
// Cần quyền menu Test và user phải có domain EAP. Domain luôn ghi là EAP (không nhận từ trình duyệt).
import { sanitizeStudentPatch, isValidMssv } from '~/data/transformers/studentJson'
import {
  EAP_DOMAIN, EAP_IMPORT_MENU_KEY, EAP_IMPORT_BATCH, EAP_IMPORT_EXTRA_KEY, EAP_EXTRA_FIELDS,
} from '~/data/schemas/eapStudentImport'

const cleanExtra = (input) => {
  const out = {}
  for (const k of EAP_EXTRA_FIELDS) {
    const v = input?.[k]
    if (typeof v === 'string' && v) out[k] = v.slice(0, 500)
  }
  return out
}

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
    seen.add(mssv)
    try {
      const obj = sanitizeStudentPatch(item.obj ?? {}, ['objProfile', 'objEng'])
      const extra = cleanExtra(item.obj?.[EAP_IMPORT_EXTRA_KEY])
      if (Object.keys(extra).length) obj[EAP_IMPORT_EXTRA_KEY] = extra
      rows.push({ mssv, obj })
    } catch (e) {
      if (!e?.invalid) throw e
      skipped.push({ mssv, reason: e.message })
    }
  }

  const r = await rpcOrThrow(event, 'import_eap_students', { p_rows: rows, p_user: email })
  return { created: r.created, updated: r.updated, unchanged: r.unchanged, skipped: [...skipped, ...r.skipped] }
})
