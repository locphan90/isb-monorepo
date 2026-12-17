// Tiện ích cho các API của hồ sơ application (menu Admission): kiểm quyền nút + nạp hồ sơ + kiểm status.
// Mọi API application đều: (1) kiểm quyền menu admission + nút của action, (2) nạp hồ sơ từ DB theo id (không tin dữ liệu client),
// (3) chỉ chạy khi status hiện tại của hồ sơ cho phép action đó (studentActions.js, `statuses`).
import { APPLICATION_MENU_KEY } from '~/data/schemas/applicationForm'
import { isApplicationStatus } from '~/data/schemas/studentStatus'
import { menuHasStudentAction, actionAllowedForStatus } from '~/data/schemas/studentActions'

export const requireApplicationAccess = async (event, buttonKey) => {
  if (!menuHasStudentAction(APPLICATION_MENU_KEY, buttonKey)) {
    throw createError({ statusCode: 403, statusMessage: 'ACTION_NOT_AVAILABLE_FOR_MENU' })
  }
  return await requireAdminAccess(event, APPLICATION_MENU_KEY, buttonKey)
}

// Hồ sơ { id, mssv, i_status, domain, obj_json (đủ mọi nhóm) } — 404 nếu không có, 409 nếu không phải application hoặc
// status hiện tại không cho phép action này.
export const loadApplicationRow = async (event, id, buttonKey) => {
  const row = await rpcOrThrow(event, 'get_student_by_id', { p_id: parseSubjectId(id) })
  if (!row) throw createError({ statusCode: 404, statusMessage: 'STUDENT_NOT_FOUND' })
  await assertStudentDomain(event, row)
  if (!isApplicationStatus(row.i_status) || !actionAllowedForStatus(buttonKey, row.i_status)) {
    throw createError({ statusCode: 409, statusMessage: 'APPLICATION_STATUS_NOT_ALLOWED' })
  }
  return row
}

// Ngày hôm nay theo giờ Việt Nam, 'YYYY-MM-DD'
export const todayVietnam = () => new Date(Date.now() + 7 * 3600 * 1000).toISOString().slice(0, 10)

export const sendXlsx = (event, buffer, fileName) => {
  setHeader(event, 'Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
  setHeader(event, 'Content-Disposition', `attachment; filename="${fileName}"`)
  setHeader(event, 'Cache-Control', 'no-store')
  return buffer
}
