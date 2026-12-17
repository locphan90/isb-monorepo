// Xuất Excel "List for exam" của một khóa (nút Exam list ở Academic Admin > Create Course).
// body: { course_id, groups }  groups = số nhóm (phòng thi), mặc định 2. Trả về file .xlsx (4 sheet với 2 nhóm: D1, D2, S1, S2).
// Danh sách sinh viên lấy từ tbl_grade giống báo cáo course-students (cùng câu SQL), sắp theo tên đúng thứ tự của template rồi chia đều.
// Quyền: menu Create Course + nút exam_list; khóa phải thuộc domain của user.
import { COURSE_MENU_KEY, COURSE_BUTTONS } from '~/data/schemas/courseSchema'
import { EXAM_LIST_MAX_GROUPS, buildExamListModel, sortStudentsForExam } from '~/data/transformers/examListModel'
import { courseStudents } from '../../utils/reports/courseStudents'
import { loadActiveCourse, assertCourseInDomain } from '../../utils/courseSchedule'
import { buildExamListWorkbook } from '../../utils/examListWorkbook'
import { loadCourseSubjectName } from '../../utils/courseSubject'

const bad = (code) => createError({ statusCode: 400, statusMessage: code })

export default defineEventHandler(async (event) => {
  const access = await requireAdminAccess(event, COURSE_MENU_KEY, COURSE_BUTTONS.EXAM_LIST)
  const body = await readBody(event)

  const params = parseReportParams({ course_id: { type: 'int', required: true } }, { course_id: body?.course_id })
  const groupsRaw = body?.groups == null || body.groups === '' ? 2 : Number(body.groups)
  if (!Number.isInteger(groupsRaw) || groupsRaw < 1 || groupsRaw > EXAM_LIST_MAX_GROUPS) throw bad('INVALID_PARAMS')

  const domains = await accessDomains(event, access)
  const course = await loadActiveCourse(event, params.course_id)
  if (!course) throw createError({ statusCode: 404, statusMessage: 'COURSE_NOT_FOUND' })
  await assertCourseInDomain(event, course, domains)

  const { rows } = await runReportQuery(event, courseStudents, { course_id: params.course_id, student_domain: await selectedDomain(event) })
  if (!rows.length) throw createError({ statusCode: 400, statusMessage: 'NO_STUDENTS' })

  const model = buildExamListModel({
    courseName: course.courseName,
    subjectName: await loadCourseSubjectName(event, course, domains, 'exam-list'),
    students: sortStudentsForExam(rows),
    groupCount: groupsRaw,
  })
  const file = await buildExamListWorkbook(model)

  setHeader(event, 'Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
  setHeader(event, 'Content-Disposition', `attachment; filename="${model.fileName}"`)
  setHeader(event, 'Cache-Control', 'no-store')
  return file
})
