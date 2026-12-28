// TẠM (demo dữ liệu cũ EAP): import điểm từ file Score Report. Body multipart: file (.xlsx).
// Quyền: menu Admission > Import Grade và user phải có domain EAP.
import { readEapScoreReport } from '../../utils/eapGradeReader'

export default defineEventHandler(async (event) => {
  const { email } = await requireAdminAccess(event, 'admission-import-grade')
  await resolveSubjectDomain(event, email, 'EAP')

  const file = (await readMultipartFormData(event))?.find((p) => p.name === 'file' && p.filename)
  if (!file) throw createError({ statusCode: 400, statusMessage: 'FILE_REQUIRED' })
  if (!/\.xlsx$/i.test(file.filename)) throw createError({ statusCode: 400, statusMessage: 'FILE_TYPE_INVALID' })
  if (file.data.length > 2 * 1024 * 1024) throw createError({ statusCode: 413, statusMessage: 'FILE_TOO_LARGE' })

  const sheet = await readEapScoreReport(file.data)
  const result = await rpcOrThrow(event, 'import_eap_grades', {
    p_course_name: sheet.courseName,
    p_subject: sheet.subject,
    p_rows: sheet.rows,
    p_user: email,
  })
  return { ...result, total: sheet.rows.length + sheet.skipped.length, skipped: [...sheet.skipped, ...result.skipped] }
})
