// Các Rate hợp lệ của một khóa ĐÃ CÓ (cùng loại môn + quý như danh sách ở form tạo khóa), cho ô Rate (per hour) của giảng viên ở hộp thoại Edit course.
// ?id=<course id>&domain=  =>  { subjectType, quarter, rates: [{ id, subjectType, rate, validFrom, validThru }] }
// Quyền: menu Create Course + nút `edit`; khóa phải còn dùng và thuộc domain của user. rates rỗng nếu không suy ra được loại môn / quý của khóa.
import { STATUS } from '#core/data/schemas/recordStatus'
import { COURSE_MENU_KEY, COURSE_BUTTONS } from '~/data/schemas/courseSchema'

export default defineEventHandler(async (event) => {
  const { email } = await requireAdminAccess(event, COURSE_MENU_KEY, COURSE_BUTTONS.EDIT)
  const q = getQuery(event)
  const id = parseCourseId(q.id)
  const domain = await resolveSubjectDomain(event, email, q.domain)

  const { data, error } = await useSupabaseAdmin(event)
    .from('tbl_course')
    .select(COURSE_LIST_COLUMNS)
    .eq('id', id)
    .eq('i_status', STATUS.ACTIVE)
    .limit(1)
  if (error) {
    console.error('[course] find failed:', error.message)
    throw createError({ statusCode: 500, statusMessage: 'DB_ERROR' })
  }
  const row = data?.[0]
  if (!row) throw createError({ statusCode: 404, statusMessage: 'COURSE_NOT_FOUND' })
  await assertCourseInDomain(event, { courseName: row.course_name }, [domain])

  return await loadCourseEditRates(event, row, domain)
})
