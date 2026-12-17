// Xuất Excel "Danh sách sinh viên" của một khóa (nút Students ở Academic Admin > Create Course).
// body: { course_id }. Trả về file .xlsx. Dữ liệu và thứ tự lấy đúng từ báo cáo "course-students" (courseStudents.js):
// sinh viên có dòng đang dùng trong tbl_grade của khóa, nối tbl_student (còn dùng), mỗi người một dòng, sắp theo tên.
// Quyền: menu Create Course + nút students; khóa phải thuộc domain của user.
import { COURSE_MENU_KEY, COURSE_BUTTONS } from '~/data/schemas/courseSchema'
import { buildStudentListRows, studentListFileName } from '~/data/transformers/studentListModel'
import { loadActiveCourse, assertCourseInDomain } from '../../utils/courseSchedule'
import { courseStudents } from '../../utils/reports/courseStudents'
import { buildStudentListWorkbook } from '../../utils/courseStudentsWorkbook'

export default defineEventHandler(async (event) => {
  const access = await requireAdminAccess(event, COURSE_MENU_KEY, COURSE_BUTTONS.STUDENTS)
  const body = await readBody(event)

  const params = parseReportParams({ course_id: { type: 'int', required: true } }, { course_id: body?.course_id })

  const domains = await accessDomains(event, access)
  const course = await loadActiveCourse(event, params.course_id)
  if (!course) throw createError({ statusCode: 404, statusMessage: 'COURSE_NOT_FOUND' })
  await assertCourseInDomain(event, course, domains)

  const { rows } = await runReportQuery(event, courseStudents, { course_id: params.course_id, student_domain: await selectedDomain(event) })
  if (!rows.length) throw createError({ statusCode: 400, statusMessage: 'NO_STUDENTS' })

  const file = await buildStudentListWorkbook({
    info: { courseName: course.courseName, subject: course.subject, startDate: course.startDate, endDate: course.endDate },
    rows: buildStudentListRows(courseStudents.sort(rows)),
  })

  setHeader(event, 'Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
  setHeader(event, 'Content-Disposition', `attachment; filename="${studentListFileName(course.courseName)}"`)
  setHeader(event, 'Cache-Control', 'no-store')
  return file
})
