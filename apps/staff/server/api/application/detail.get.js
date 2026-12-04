// Hồ sơ application ĐẦY ĐỦ mọi trường (cho form Edit Application, không phụ thuộc cấu hình Student Data Display).
// ?id=  Cần quyền menu Admission + nút edit_application; chỉ hồ sơ status 20-29.
import { filterStudentJson, STUDENT_GROUP_KEYS } from '~/data/transformers/studentJson'
import { APPLICATION_BUTTONS } from '~/data/schemas/applicationForm'

export default defineEventHandler(async (event) => {
  await requireApplicationAccess(event, APPLICATION_BUTTONS.EDIT)
  const row = await loadApplicationRow(event, getQuery(event).id, APPLICATION_BUTTONS.EDIT)
  return { id: row.id, mssv: row.mssv, i_status: row.i_status, obj_json: filterStudentJson(row.obj_json, STUDENT_GROUP_KEYS) }
})
