// Đổi status sinh viên và ghi thêm một dòng lịch sử. body: { menuKey, id, requestDate, newStatus, fromDate, toDate, reason, keepFee }
// Cần quyền menu và nút "Change Status". Status hợp lệ theo domain của sinh viên (data/schemas/studentStatusChange.js).
import { buildStatusChange, canChangeStatus } from '~/data/schemas/studentStatusChange'

export default defineEventHandler(async (event) => {
  const body = (await readBody(event)) || {}
  const { email } = await requireStudentAccess(event, body.menuKey, 'change_status')
  const id = parseSubjectId(body.id)
  const current = await rpcOrThrow(event, 'get_student_by_id', { p_id: id })
  if (!current) throw createError({ statusCode: 404, statusMessage: 'STUDENT_NOT_FOUND' })
  await assertStudentDomain(event, current)
  if (!canChangeStatus(current.status)) throwInvalid('Status can only be changed for Current or Defer students.')

  const { error, status, entry } = buildStatusChange(body, current.domain)
  if (error) throwInvalid(error)

  const ok = await rpcOrThrow(event, 'change_student_status', {
    p_id: id,
    p_status: status,
    p_entry: { ...entry, CreatedBy: email, CreatedAt: new Date().toISOString() },
    p_user: email,
  })
  if (!ok) throw createError({ statusCode: 404, statusMessage: 'STUDENT_NOT_FOUND' })
  return { ok: true }
})
