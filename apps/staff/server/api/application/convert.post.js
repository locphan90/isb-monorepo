// Chuyển hồ sơ application đang Offered thành sinh viên chính thức. body: { id, mssv, klass }
// Quyền: menu Admission + nút convert_to_student; chỉ hồ sơ 5-OFFERED. DB làm trong một câu lệnh: mssv mới, objProfile.Klass,
// objProfile.ApplicationID (mã cũ), status -> 1-CURRENT. MSSV đã có người dùng -> 409 STUDENT_DUPLICATED.
import { isValidMssv } from '~/data/transformers/studentJson'
import { APPLICATION_BUTTONS } from '~/data/schemas/applicationForm'

export default defineEventHandler(async (event) => {
  await requireApplicationAccess(event, APPLICATION_BUTTONS.CONVERT)
  const body = (await readBody(event)) || {}
  const mssv = String(body.mssv ?? '').trim()
  const klass = String(body.klass ?? '').trim()
  if (!isValidMssv(mssv) || !klass || klass.length > 50) throw createError({ statusCode: 400, statusMessage: 'INVALID_BODY' })

  const row = await loadApplicationRow(event, body.id, APPLICATION_BUTTONS.CONVERT)
  return await rpcOrThrow(event, 'convert_application_to_student', { p_id: row.id, p_mssv: mssv, p_klass: klass })
})
