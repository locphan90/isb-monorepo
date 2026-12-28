// Xuất Excel đăng ký phòng học (Academic Admin > Course Schedule > Room booking report).
// body: { course_id, from, to, booker, phone, email } ('YYYY-MM-DD', gồm cả hai đầu, tối đa ROOM_REPORT_MAX_DAYS ngày; booker/phone/email điền chung cho mọi dòng).
// Chỉ lấy khóa course_id (khóa đang chọn ở danh sách bên trái, phải thuộc domain của user): mọi buổi có phòng của khóa đó trong khoảng ngày; mỗi buổi một dòng theo mẫu: Room, Booking Date, From, To, Booker, Phone, Email, Host, Title (= note của buổi), Description (= số học viên của khóa).
// Quyền: menu Course Schedule + nút room_report.
import { STATUS, ACTIVE_OR_NULL_FILTER } from '#core/data/schemas/recordStatus'
import { STATUS_GROUP } from '~/data/schemas/studentStatus'
import { COURSE_SCHEDULE_MENU_KEY, COURSE_SCHEDULE_BUTTONS } from '~/data/schemas/courseScheduleSchema'
import { safeFileBase } from '~/data/transformers/markSheetModel'
import { loadActiveCourse, assertCourseInDomain } from '../../utils/courseSchedule'
import { buildRoomReportWorkbook, roomReportFileName } from '../../utils/roomReportWorkbook'

const PAGE = 1000 // PostgREST mặc định chỉ trả tối đa 1000 dòng một lần
const dbError = (what, error) => {
  console.error(`[room-report] ${what} query failed:`, error.message)
  return createError({ statusCode: 500, statusMessage: 'DB_ERROR' })
}

// Map course_id -> số sinh viên (mssv khác nhau, còn dùng). Phân trang tbl_grade vì có thể hơn 1000 dòng.
const countStudentsByCourse = async (db, courseIds, domain) => {
  const mssvByCourse = new Map() // course_id -> Set(mssv)
  for (let i = 0; i < courseIds.length; i += 200) {
    const ids = courseIds.slice(i, i + 200)
    for (let offset = 0; ; offset += PAGE) {
      const { data, error } = await db
        .from('tbl_grade')
        .select('course_id, mssv')
        .in('course_id', ids)
        .or(ACTIVE_OR_NULL_FILTER)
        .order('id')
        .range(offset, offset + PAGE - 1)
      if (error) throw dbError('grade', error)
      for (const g of data || []) {
        const id = Number(g.course_id)
        if (!mssvByCourse.has(id)) mssvByCourse.set(id, new Set())
        mssvByCourse.get(id).add(g.mssv)
      }
      if ((data || []).length < PAGE) break
    }
  }

  // Bỏ sinh viên đã hủy (tbl_student.s_status = 0) và sinh viên thuộc domain khác
  const allMssv = [...new Set([...mssvByCourse.values()].flatMap((set) => [...set]))]
  const cancelled = new Set()
  const here = new Set()
  const elsewhere = new Set()
  for (let i = 0; i < allMssv.length; i += 200) {
    const { data, error } = await db
      .from('tbl_student')
      .select('mssv, s_status, domain')
      .in('mssv', allMssv.slice(i, i + 200))
    if (error) throw dbError('student', error)
    for (const s of data || []) {
      const other = String(s.domain ?? '').trim().toUpperCase() !== domain.toUpperCase()
      if (other) elsewhere.add(s.mssv)
      else {
        here.add(s.mssv)
        if (Number(s.s_status) === STATUS_GROUP.DELETED) cancelled.add(s.mssv)
      }
    }
  }
  // Một MSSV có thể có bản ghi ở nhiều domain: chỉ bỏ khi KHÔNG có bản ghi nào ở domain đang chọn
  for (const m of elsewhere) if (!here.has(m)) cancelled.add(m)

  const out = new Map()
  for (const [id, set] of mssvByCourse) out.set(id, [...set].filter((m) => !cancelled.has(m)).length)
  return out
}

export default defineEventHandler(async (event) => {
  const access = await requireAdminAccess(event, COURSE_SCHEDULE_MENU_KEY, COURSE_SCHEDULE_BUTTONS.ROOM_REPORT)
  const domains = await accessDomains(event, access)
  const body = await readBody(event)
  const { from, to } = parseDateRange(body)
  const booker = parseBooker(body)

  const courseId = Number(body?.course_id)
  if (!Number.isInteger(courseId) || courseId <= 0) throw createError({ statusCode: 400, statusMessage: 'INVALID_BODY' })
  const course = await loadActiveCourse(event, courseId)
  if (!course) throw createError({ statusCode: 404, statusMessage: 'COURSE_NOT_FOUND' })
  await assertCourseInDomain(event, course, domains)

  const db = useSupabaseAdmin(event)

  // Các buổi trong khoảng ngày (phân trang vì có thể hơn 1000 buổi)
  const sessions = []
  for (let offset = 0; ; offset += PAGE) {
    const { data, error } = await db
      .from('tbl_course_schedule')
      .select('course_id, session_date, start_time, end_time, room, lecturer_email, lecturer_name, note')
      .eq('i_status', STATUS.ACTIVE)
      .eq('course_id', courseId)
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
      .select('id, domain, course_name')
      .in('domain', domains)
      .eq('i_status', STATUS.ACTIVE)
      .in('id', courseIds.slice(i, i + 200))
    if (error) throw dbError('course', error)
    for (const c of data || []) courseNames.set(Number(c.id), c.course_name)
  }

  // Số học viên mỗi khóa: đếm mssv khác nhau trong tbl_grade (dòng đang dùng), chỉ tính sinh viên còn dùng — cùng cách với báo cáo "Students"
  const studentCount = await countStudentsByCourse(db, courseIds, await selectedDomain(event))

  const rows = withRoom
    .filter((s) => courseNames.has(Number(s.course_id)))
    .map((s) => ({
      date: toDateOnly(s.session_date),
      start: s.start_time,
      end: s.end_time,
      room: String(s.room).trim(),
      className: courseNames.get(Number(s.course_id)),
      lecturer: s.lecturer_name || s.lecturer_email || '',
      // Title lấy từ note của buổi; chưa có note thì dùng tên lớp để dòng không bị trống
      title: String(s.note || '').trim() || courseNames.get(Number(s.course_id)),
      description: `${studentCount.get(Number(s.course_id)) || 0} học viên`,
    }))
  if (!rows.length) throw createError({ statusCode: 400, statusMessage: 'NO_SESSIONS' })

  const file = await buildRoomReportWorkbook({ rows, booker })

  setHeader(event, 'Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
  setHeader(event, 'Content-Disposition', `attachment; filename="${roomReportFileName(from, to, safeFileBase(course.courseName))}"`)
  setHeader(event, 'Cache-Control', 'no-store')
  return file
})
