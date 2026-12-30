// Quyền + sinh viên cho /api/student-advisor/english-*
export const loadEnglishStudent = async (event, menuKey, id) => {
  const { email } = await requireStudentAccess(event, menuKey, 'update_english')
  const student = await rpcOrThrow(event, 'get_student_by_id', { p_id: parseSubjectId(id) })
  if (!student) throw createError({ statusCode: 404, statusMessage: 'STUDENT_NOT_FOUND' })
  await assertStudentDomain(event, student)
  return { email, student }
}
