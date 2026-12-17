// Xuất Excel "MarkSheet" của một khóa (nút MarkSheet ở Academic Admin > Create Course).
// body: { course_id }. Trả về file .xlsx: Student ID, ID Stage 2 (trống), Full Name, A1..A4 (trống), Grade (trống), Class, Email, DOB, Company, Position.
// Danh sách sinh viên: tbl_grade (dòng đang dùng của khóa) nối tbl_student (còn dùng) theo mssv, giống báo cáo course-students;
// thông tin lấy từ tbl_student.obj_json (objProfile: Klass, SchoolMail, DOB, Company, Position).
// Quyền: menu Create Course + nút mark_sheet; khóa phải thuộc domain của user.
import { COURSE_MENU_KEY, COURSE_BUTTONS } from '~/data/schemas/courseSchema'
import { buildMarkSheetModel } from '~/data/transformers/markSheetModel'
import { loadActiveCourse, assertCourseInDomain } from '../../utils/courseSchedule'
import { buildMarkSheetWorkbook } from '../../utils/markSheetWorkbook'

// FullName nằm trong objProfile (bản ghi cũ còn ở gốc obj_json nên lấy cả hai). Mỗi sinh viên một dòng dù tbl_grade có dòng trùng.
const markSheetStudents = {
  sql: `
    select
      s.mssv                                                        as mssv,
      coalesce(nullif(btrim(s.obj_json->'objProfile'->>'FullName'), ''),
               nullif(btrim(s.obj_json->>'FullName'), ''), '')      as full_name,
      s.obj_json->'objProfile'->>'Klass'                            as klass,
      s.obj_json->'objProfile'->>'SchoolMail'                       as email,
      s.obj_json->'objProfile'->>'DOB'                              as dob,
      s.obj_json->'objProfile'->>'Company'                          as company,
      s.obj_json->'objProfile'->>'Position'                         as position
    from (
      select distinct g.mssv
      from public.tbl_grade g
      where g.course_id = (:course_id)::bigint
        and coalesce(g.i_status, 1) = 1
    ) e
    join public.tbl_student s on s.mssv = e.mssv and coalesce(s.i_status, 1) <> 0 and upper(btrim(s.domain)) = upper(btrim(:student_domain))
    order by s.mssv
  `,
}

export default defineEventHandler(async (event) => {
  const access = await requireAdminAccess(event, COURSE_MENU_KEY, COURSE_BUTTONS.MARK_SHEET)
  const body = await readBody(event)

  const params = parseReportParams({ course_id: { type: 'int', required: true } }, { course_id: body?.course_id })

  const domains = await accessDomains(event, access)
  const course = await loadActiveCourse(event, params.course_id)
  if (!course) throw createError({ statusCode: 404, statusMessage: 'COURSE_NOT_FOUND' })
  await assertCourseInDomain(event, course, domains)

  const { rows } = await runReportQuery(event, markSheetStudents, { course_id: params.course_id, student_domain: await selectedDomain(event) })
  if (!rows.length) throw createError({ statusCode: 400, statusMessage: 'NO_STUDENTS' })

  const model = buildMarkSheetModel({ courseName: course.courseName, students: rows })
  const file = await buildMarkSheetWorkbook(model)

  setHeader(event, 'Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
  setHeader(event, 'Content-Disposition', `attachment; filename="${model.fileName}"`)
  setHeader(event, 'Cache-Control', 'no-store')
  return file
})
