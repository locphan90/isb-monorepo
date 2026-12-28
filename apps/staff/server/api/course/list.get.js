// Danh sách khóa của domain cho form Create Course.
// ?domain=MBA&includePast=1  =>  { today, courses: [...] }
// Mặc định chỉ khóa chưa kết thúc (end_date >= hôm nay theo giờ Việt Nam); includePast=1 thêm cả khóa đã kết thúc.
// Quyền: menu Create Course. Domain do server xác nhận theo user; lọc theo cột tbl_course.domain.
import { STATUS } from '#core/data/schemas/recordStatus'
import { COURSE_MENU_KEY } from '~/data/schemas/courseSchema'

export default defineEventHandler(async (event) => {
  const { email } = await requireAdminAccess(event, COURSE_MENU_KEY)
  const q = getQuery(event)
  const domain = await resolveSubjectDomain(event, email, q.domain)
  const includePast = q.includePast === '1'
  const today = todayVN()

  let query = useSupabaseAdmin(event)
    .from('tbl_course')
    .select(COURSE_LIST_COLUMNS)
    .eq('i_status', STATUS.ACTIVE)
    .eq('domain', domain)
    .order('start_date', { ascending: false })
    .order('id', { ascending: false })
    .limit(1000)
  if (!includePast) query = query.or(`end_date.gte.${today},end_date.is.null`)

  const { data, error } = await query
  if (error) {
    console.error('[course] list query failed:', error.message)
    throw createError({ statusCode: 500, statusMessage: 'DB_ERROR' })
  }

  const courses = (data || []).map((r) => toCourseRow(r, today))
  // NoOfStudent / NoOfMark / NoOfCheck
  const stats = courses.length ? await rpcOrThrow(event, 'course_stats', { p_course_ids: courses.map((c) => c.id) }) : {}
  for (const c of courses) Object.assign(c, { students: 0, marked: 0, checked: 0 }, stats?.[c.id])
  return { today, courses }
})
