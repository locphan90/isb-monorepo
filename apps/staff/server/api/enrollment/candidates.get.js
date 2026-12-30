// ?courseId= => sinh viên rớt môn của khóa mà chưa đạt lại; ?mssv= => tìm theo MSSV; ?klasses=1 => danh sách Klass
import { ENROLLMENT_BUTTONS } from '~/data/schemas/enrollmentSchema'

export default defineEventHandler(async (event) => {
  const { domain } = await enrollmentContext(event, ENROLLMENT_BUTTONS.ENROLL)
  const q = getQuery(event)
  if (q.klasses) return { klasses: await rpcOrThrow(event, 'enrollment_klasses', { p_domain: domain }) }
  if (q.mssv) return { students: await rpcOrThrow(event, 'enrollment_find_students', { p_domain: domain, p_mssv: String(q.mssv).slice(0, 50) }) }
  const p_course_id = enrollmentCourseId(q.courseId)
  return { students: await rpcOrThrow(event, 'enrollment_failed_students', { p_course_id, p_domain: domain }) }
})
