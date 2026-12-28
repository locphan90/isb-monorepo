// Học viên của một khóa kèm trạng thái khóa điểm. ?id=&domain=
import { COURSE_MENU_KEY, COURSE_BUTTONS } from '~/data/schemas/courseSchema'

export default defineEventHandler(async (event) => {
  const { email } = await requireAdminAccess(event, COURSE_MENU_KEY, COURSE_BUTTONS.LOCK_GRADES)
  const q = getQuery(event)
  const domain = await resolveSubjectDomain(event, email, q.domain)
  const course = await loadCourseRow(event, parseCourseId(q.id), domain)
  const db = useSupabaseAdmin(event)
  const fail = (error) => {
    console.error('[course] locks query failed:', error.message)
    throw createError({ statusCode: 500, statusMessage: 'DB_ERROR' })
  }
  const { data: grades, error } = await db.from('tbl_grade')
    .select('mssv, is_locked').eq('course_id', course.id).or('i_status.eq.1,i_status.is.null').order('mssv').limit(1000)
  if (error) fail(error)
  const names = new Map()
  const ids = (grades || []).map((g) => g.mssv)
  for (let i = 0; i < ids.length; i += 200) {
    const res = await db.from('tbl_student').select('mssv, obj_json').eq('domain', course.domain).in('mssv', ids.slice(i, i + 200))
    if (res.error) fail(res.error)
    for (const s of res.data || []) names.set(s.mssv, s.obj_json?.objProfile?.FullName || '')
  }
  return { students: (grades || []).map((g) => ({ mssv: g.mssv, name: names.get(g.mssv) || '', locked: g.is_locked === true })) }
})
