// Khóa / mở khóa điểm. body: { domain, courseIds: [..], mssv?: [..], locked }
// Không có mssv: cả khóa (một hoặc nhiều khóa). Có mssv: các học viên đó của một khóa. Quyền: nút lock_grades.
import { COURSE_MENU_KEY, COURSE_BUTTONS } from '~/data/schemas/courseSchema'

export default defineEventHandler(async (event) => {
  const { email } = await requireAdminAccess(event, COURSE_MENU_KEY, COURSE_BUTTONS.LOCK_GRADES)
  const body = (await readBody(event)) || {}
  const domain = await resolveSubjectDomain(event, email, body.domain)
  const ids = Array.isArray(body.courseIds) ? [...new Set(body.courseIds.map(Number))] : []
  const mssv = Array.isArray(body.mssv) ? body.mssv.map(String) : null
  if (!ids.length || ids.length > 1000 || ids.some((n) => !Number.isSafeInteger(n) || n <= 0)
    || typeof body.locked !== 'boolean' || (mssv && (ids.length !== 1 || !mssv.length || mssv.length > 2000))) {
    throwInvalid('Invalid data.')
  }
  // mọi khóa phải thuộc domain của user
  const { data, error } = await useSupabaseAdmin(event).from('tbl_course').select('domain').in('id', ids)
  if (error) {
    console.error('[course] lock check failed:', error.message)
    throw createError({ statusCode: 500, statusMessage: 'DB_ERROR' })
  }
  if ((data || []).length !== ids.length || data.some((r) => !courseInDomain(r, [domain]))) {
    throw createError({ statusCode: 404, statusMessage: 'COURSE_NOT_FOUND' })
  }
  const count = await rpcOrThrow(event, 'set_grade_lock', { p_course_ids: ids, p_mssv: mssv, p_locked: body.locked, p_user: email })
  return { count }
})
