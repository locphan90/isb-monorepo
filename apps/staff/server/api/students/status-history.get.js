// Status hiện tại + lịch sử đổi status của một sinh viên. query: menuKey, id. Cần quyền menu và nút "Change Status".
export default defineEventHandler(async (event) => {
  const q = getQuery(event)
  await requireStudentAccess(event, q.menuKey, 'change_status')
  const current = await rpcOrThrow(event, 'get_student_by_id', { p_id: parseSubjectId(q.id) })
  if (!current) throw createError({ statusCode: 404, statusMessage: 'STUDENT_NOT_FOUND' })
  await assertStudentDomain(event, current)
  const history = current.obj_json?.StatusHistory
  return { status: current.status, domain: current.domain, history: Array.isArray(history) ? history : [] }
})
