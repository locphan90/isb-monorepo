// Import điểm từ file MarkSheet đã nhập tay (nút Import grades ở Academic Admin > Create Course).
// Body multipart: course_id + file (.xlsx là file MarkSheet đã xuất ra từ nút MarkSheet rồi nhập A1..A4, Grade).
// Quy tắc:
//   - Tên khóa ở ô B1 của file phải TRÙNG tên khóa đang chọn; khác thì KHÔNG import gì cả (COURSE_MISMATCH, kèm tên khóa trong file).
//   - Khớp từng dòng theo Student ID (MSSV) với tbl_grade của khóa; MSSV không thuộc khóa thì bỏ qua dòng đó.
//   - Ô điểm trống = giữ nguyên điểm cũ; chỉ ô có giá trị mới ghi đè. A1..A4 ghi vào obj_json.objResult, Grade ghi vào obj_json.Grade.
//   - Grade: ô Grade có giá trị (kể cả FNS / FCD / CF do admin nhập) thì lấy đúng giá trị đó. Ô Grade trống hoặc file KHÔNG có cột Grade thì
//     app tự tính từ tổng A1..A4 (HD >= 85, D >= 75, C >= 65, P >= 50, F < 50; hàm SQL calc_grade) và GHI ĐÈ Grade cũ
//     (kể cả FNS / FCD / CF của lần import trước; muốn giữ thì nhập lại ở ô Grade của file).
// Quyền: menu Create Course + nút import_grades; khóa phải thuộc domain của user.
// Trả về: { courseName, total, updated, blank, hasGradeColumn, autoGraded: [{ mssv, grade }], skipped: [{ row, mssv, reason }] } (row = số dòng trong file).
import { COURSE_MENU_KEY, COURSE_BUTTONS, GRADE_IMPORT_MAX_BYTES } from '~/data/schemas/courseSchema'
import { sameCourseName, buildGradeImport } from '~/data/transformers/gradeImport'
import { loadActiveCourse, assertCourseInDomain, parseCourseId } from '../../utils/courseSchedule'
import { readGradeSheet } from '../../utils/gradeImportReader'

export default defineEventHandler(async (event) => {
  const access = await requireAdminAccess(event, COURSE_MENU_KEY, COURSE_BUTTONS.IMPORT_GRADES)

  const parts = await readMultipartFormData(event)
  const file = parts?.find((p) => p.name === 'file' && p.filename)
  if (!file) throw createError({ statusCode: 400, statusMessage: 'FILE_REQUIRED' })
  if (!/\.xlsx$/i.test(file.filename)) throw createError({ statusCode: 400, statusMessage: 'FILE_TYPE_INVALID' })
  if (file.data.length > GRADE_IMPORT_MAX_BYTES) throw createError({ statusCode: 413, statusMessage: 'FILE_TOO_LARGE' })
  const courseId = parseCourseId(parts.find((p) => p.name === 'course_id')?.data?.toString('utf8'))

  const domains = await accessDomains(event, access)
  const course = await loadActiveCourse(event, courseId)
  if (!course) throw createError({ statusCode: 404, statusMessage: 'COURSE_NOT_FOUND' })
  await assertCourseInDomain(event, course, domains)

  const sheet = await readGradeSheet(file.data)

  // Sai khóa: dừng ngay, không ghi gì
  if (!sameCourseName(sheet.courseName, course.courseName)) {
    throw createError({
      statusCode: 400,
      statusMessage: 'COURSE_MISMATCH',
      data: { fileCourse: sheet.courseName, course: course.courseName },
    })
  }

  const { updates, skipped, blank } = buildGradeImport(sheet.rows)

  let updated = 0
  let autoGraded = []
  let locked = []
  if (updates.length) {
    const result = await rpcOrThrow(event, 'import_course_grades', {
      p_course_id: courseId,
      p_rows: updates.map((u) => ({
        mssv: u.mssv,
        scores: u.scores,
        ...(u.grade !== undefined ? { grade: u.grade } : {}),
        ...(u.autoGrade ? { auto_grade: true } : {}),
      })),
      p_user: access.email,
    })
    const matched = new Set((result?.matched || []).map(String))
    locked = (result?.locked || []).map(String)
    updated = matched.size
    autoGraded = Array.isArray(result?.graded) ? result.graded : []
    // MSSV không có trong khóa (hoặc dòng điểm đã hủy): báo lại theo số dòng của file
    for (const u of updates) {
      if (!matched.has(u.mssv)) {
        skipped.push({ row: u.row, mssv: u.mssv, reason: locked.includes(u.mssv) ? 'Grades are locked for this student.' : 'This student is not in this course.' })
      }
    }
  }

  skipped.sort((a, b) => a.row - b.row)
  return { courseName: course.courseName, total: sheet.rows.length, updated, blank, locked, hasGradeColumn: sheet.hasGradeColumn, autoGraded, skipped }
})
