// Bảng điểm của CHÍNH sinh viên đang đăng nhập (đọc từ tbl_grade). Không nhận tham số: MSSV lấy từ email trong session.
// => { student: { mssv, fullName }, grades: [{ id, courseName, subject, a1, a2, a3, a4, total, grade }] }
export default defineEventHandler(async (event) => {
  const user = await requireStudentSession(event)
  const student = await rpcOrThrow(event, 'get_student_self', { p_email: user.email })
  const mssv = String(student?.mssv ?? '').trim()
  if (!mssv) throw createError({ statusCode: 403, statusMessage: 'EMAIL_NOT_REGISTERED' })

  const grades = await loadStudentGrades(event, mssv)
  const fullName = String(student.fullName ?? student.profile?.FullName ?? '').trim()
  return { student: { mssv, fullName }, grades }
})
