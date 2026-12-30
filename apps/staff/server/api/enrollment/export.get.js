// Excel danh sách sinh viên đăng ký của một khóa (mẫu StudentList_Template): ?courseId=
import { ENROLLMENT_BUTTONS } from '~/data/schemas/enrollmentSchema'
import { buildEnrollmentWorkbook } from '../../utils/enrollmentWorkbook'

export default defineEventHandler(async (event) => {
  const { domain } = await enrollmentContext(event, ENROLLMENT_BUTTONS.EXPORT)
  const id = enrollmentCourseId(getQuery(event).courseId)
  // RPC đã kiểm tra khóa thuộc domain
  const students = await rpcOrThrow(event, 'enrollment_students', { p_course_id: id, p_domain: domain })
  const course = (await loadEnrollmentCourses(event, domain)).find((c) => Number(c.id) === id)

  setHeader(event, 'Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
  setHeader(event, 'Cache-Control', 'no-store')
  return await buildEnrollmentWorkbook({
    courseName: course?.course_name || '',
    lecturer: course?.obj_lecturer?.[0]?.name || '',
    students,
  })
})
