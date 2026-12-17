// Tạo hồ sơ application (status 20 = Prospect). body: { mssv, objJson, domain }. Cần quyền menu Admission và nút Add Application
// (form Add Application thay form Add Student cũ của Registrar).
// Domain xác nhận theo user (không tin trình duyệt); objJson chỉ giữ các trường có trong schema, đúng kiểu.
import { STUDENT_GROUP_KEYS, sanitizeStudentPatch, isValidMssv } from '~/data/transformers/studentJson'
import { APPLICATION_MENU_KEY, APPLICATION_ADD_BUTTON } from '~/data/schemas/applicationForm'
import { validateApplicationPatch } from '~/data/transformers/applicationForm'
import { APPLICATION_STATUS } from '~/data/schemas/studentStatus'

export default defineEventHandler(async (event) => {
  const { email } = await requireAdminAccess(event, APPLICATION_MENU_KEY, APPLICATION_ADD_BUTTON)
  const body = (await readBody(event)) || {}
  const domain = await resolveSubjectDomain(event, email, body.domain)

  const mssv = String(body.mssv ?? '').trim()
  if (!isValidMssv(mssv)) throwInvalid('MSSV may only contain letters, digits, "." "_" and "-" (max 40 characters).')

  const obj = sanitizeOrThrow(() => sanitizeStudentPatch(body.objJson ?? {}, STUDENT_GROUP_KEYS))
  const invalid = validateApplicationPatch(obj)
  if (invalid) throwInvalid(invalid)
  const student = await rpcOrThrow(event, 'create_student', { p_mssv: mssv, p_obj: obj, p_domain: domain, p_status: APPLICATION_STATUS.PROSPECT })
  return { student }
})
