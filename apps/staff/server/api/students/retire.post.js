// Xóa mềm sinh viên (status = 0-DELETED). body: { menuKey, id }. Cần quyền menu và nút "Edit Student" (nút Delete nằm trong cửa sổ sửa).
export default defineEventHandler(async (event) => {
  const body = (await readBody(event)) || {}
  await requireStudentAccess(event, body.menuKey, STUDENT_EDIT_BUTTON)
  const id = parseSubjectId(body.id)
  const current = await rpcOrThrow(event, 'get_student_by_id', { p_id: id })
  if (!current) throw createError({ statusCode: 404, statusMessage: 'STUDENT_NOT_FOUND' })
  await assertStudentDomain(event, current)
  await rpcOrThrow(event, 'retire_student', { p_id: id })
  return { ok: true }
})
