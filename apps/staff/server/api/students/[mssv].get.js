// Chi tiết một sinh viên theo MSSV. ?menuKey=  Cần quyền menu đó; chỉ trả các nhóm trường phòng ban được xem.
import { filterStudentJson, isValidMssv } from '~/data/transformers/studentJson'
import { assertStudentDomain, selectedDomain } from '../../utils/studentDomain'
import { getMenuStatusScope, statusGroup } from '~/data/schemas/studentStatus'

export default defineEventHandler(async (event) => {
  const menuKey = getQuery(event).menuKey
  const { groups } = await requireStudentAccess(event, menuKey)

  const mssv = String(getRouterParam(event, 'mssv') ?? '').trim()
  if (!isValidMssv(mssv)) throw createError({ statusCode: 400, statusMessage: 'INVALID_BODY' })

  const row = await rpcOrThrow(event, 'get_student', { p_mssv: mssv, p_domain: await selectedDomain(event) })
  if (!row) throw createError({ statusCode: 404, statusMessage: 'STUDENT_NOT_FOUND' })
  await assertStudentDomain(event, row)
  // Chỉ thấy hồ sơ có status trong phạm vi của menu (vd Registrar không mở được application bằng đường dẫn trực tiếp)
  if (!getMenuStatusScope(menuKey).includes(statusGroup(row.status))) throw createError({ statusCode: 404, statusMessage: 'STUDENT_NOT_FOUND' })
  return { id: row.id, mssv: row.mssv, status: row.status, obj_json: filterStudentJson(row.obj_json, groups) }
})
