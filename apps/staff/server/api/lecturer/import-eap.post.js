// Import / cập nhật giảng viên EAP + GUP (System > Test > Import EAP Lecturer). multipart: file (.xlsx).
// Cần quyền menu Lecturer Profile (có CCCD, mã số thuế, ngân hàng) và user có domain EAP. Domain luôn là EAP.
import { LECTURER_MENU_KEY, LECTURER_IMPORT_MAX_ROWS, LECTURER_IMPORT_MAX_BYTES } from '~/data/schemas/lecturerSchema'
import { buildEapLecturers } from '~/data/transformers/eapLecturerImport'
import { todayVN } from '../../../../../packages/core/data/transformers/scheduleDates.js'

export default defineEventHandler(async (event) => {
  const { email: user } = await requireAdminAccess(event, LECTURER_MENU_KEY)
  await resolveSubjectDomain(event, user, 'EAP')

  const parts = await readMultipartFormData(event)
  const file = parts?.find((p) => p.name === 'file' && p.filename)
  if (!file) throw createError({ statusCode: 400, statusMessage: 'FILE_REQUIRED' })
  if (!/\.xlsx$/i.test(file.filename)) throw createError({ statusCode: 400, statusMessage: 'FILE_TYPE_INVALID' })
  if (file.data.length > LECTURER_IMPORT_MAX_BYTES) throw createError({ statusCode: 413, statusMessage: 'FILE_TOO_LARGE' })

  const rows = await readEapLecturerRows(file.data, LECTURER_IMPORT_MAX_ROWS)
  const { lecturers, skipped, warnings } = buildEapLecturers(rows, todayVN())

  const valid = []
  for (const l of lecturers) {
    try {
      // cùng bộ kiểm tra với form Lecturer Profile
      const p = parseLecturerBody({ ...l, contractStart: null, contractEnd: null })
      const obj = Object.fromEntries(Object.entries(p.objJson).filter(([, v]) => v !== null))
      valid.push({
        sheet: l.sheet, row: l.row, placeholder: l.placeholder,
        email: p.email, full_name: p.fullName, type: p.type, highest_degree: p.highestDegree, obj,
      })
    } catch {
      skipped.push({ sheet: l.sheet, row: l.row, name: l.fullName, reason: 'A value is not valid (too long or wrong format).' })
    }
  }

  const r = await rpcOrThrow(event, 'import_eap_lecturers', { p_rows: valid, p_user: user })
  return {
    total: rows.length, created: r.created, updated: r.updated, unchanged: r.unchanged,
    placeholders: r.placeholders, skipped: [...skipped, ...r.skipped], warnings,
  }
})
