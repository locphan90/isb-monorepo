// Xuất Excel đăng ký phòng học (Academic Admin > Course Schedule > Room booking report).
// body: { from, to } ('YYYY-MM-DD', gồm cả hai đầu, tối đa ROOM_REPORT_MAX_DAYS ngày).
// Lấy mọi buổi có phòng của các khóa thuộc domain của user trong khoảng ngày; mỗi buổi một dòng: phòng, lớp (tên khóa), giảng viên, ngày, giờ.
// Quyền: menu Course Schedule + nút room_report.
import { STATUS } from '#core/data/schemas/recordStatus'
import { COURSE_SCHEDULE_MENU_KEY, COURSE_SCHEDULE_BUTTONS } from '~/data/schemas/courseScheduleSchema'
import { buildRoomReportWorkbook, roomReportFileName } from '../../utils/roomReportWorkbook'

const PAGE = 1000 // PostgREST mặc định chỉ trả tối đa 1000 dòng một lần
const dbError = (what, error) => {
  console.error(`[room-report] ${what} query failed:`, error.message)
  return createError({ statusCode: 500, statusMessage: 'DB_ERROR' })
}

export default defineEventHandler(async (event) => {
  const access = await requireAdminAccess(event, COURSE_SCHEDULE_MENU_KEY, COURSE_SCHEDULE_BUTTONS.ROOM_REPORT)
  const domains = await accessDomains(event, access)
  const { from, to } = parseDateRange(await readBody(event))

  const db = useSupabaseAdmin(event)

  // Các buổi trong khoảng ngày (phân trang vì có thể hơn 1000 buổi)
  const sessions = []
  for (let offset = 0; ; offset += PAGE) {
    const { data, error } = await db
      .from('tbl_course_schedule')
      .select('course_id, session_date, start_time, end_time, room, lecturer_email, lecturer_name')
      .eq('i_status', STATUS.ACTIVE)
      .gte('session_date', from)
      .lte('session_date', to)
      .order('session_date')
      .order('id')
      .range(offset, offset + PAGE - 1)
    if (error) throw dbError('schedule', error)
    sessions.push(...(data || []))
    if ((data || []).length < PAGE) break
  }

  // Chỉ lấy buổi đã có phòng (báo cáo đăng ký phòng)
  const withRoom = sessions.filter((s) => String(s.room || '').trim())
  const courseIds = [...new Set(withRoom.map((s) => s.course_id))]

  // Tên khóa (lớp) của các buổi đó, chỉ khóa còn dùng và thuộc domain của user
  const courseNames = new Map()
  for (let i = 0; i < courseIds.length; i += 200) {
    const { data, error } = await db
      .from('tbl_course')
      .select('id, course_name')
      .eq('i_status', STATUS.ACTIVE)
      .in('id', courseIds.slice(i, i + 200))
    if (error) throw dbError('course', error)
    for (const c of data || []) courseNames.set(Number(c.id), c.course_name)
  }
  const subjectCodes = await loadDomainSubjectCodes(event, domains)

  const rows = withRoom
    .filter((s) => courseInDomain(courseNames.get(Number(s.course_id)), subjectCodes))
    .map((s) => ({
      date: toDateOnly(s.session_date),
      start: s.start_time,
      end: s.end_time,
      room: String(s.room).trim(),
      className: courseNames.get(Number(s.course_id)),
      lecturer: s.lecturer_name || s.lecturer_email || '',
    }))
  if (!rows.length) throw createError({ statusCode: 400, statusMessage: 'NO_SESSIONS' })

  const file = await buildRoomReportWorkbook({ from, to, rows })

  setHeader(event, 'Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
  setHeader(event, 'Content-Disposition', `attachment; filename="${roomReportFileName(from, to)}"`)
  setHeader(event, 'Cache-Control', 'no-store')
  return file
})
