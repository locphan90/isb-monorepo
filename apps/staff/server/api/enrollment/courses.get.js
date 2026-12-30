// ?quarter=2026Q4 => { quarter, quarters, courses: [{ id, courseName, subject, lecturer, students, locked }] }
import { courseQuarter } from '~/data/transformers/courseProgressModel'
import { buildQuarterOptions, isQuarter, quarterOfDate } from '~/data/transformers/subjectTransformer'

export default defineEventHandler(async (event) => {
  const { domain } = await enrollmentContext(event)
  const today = todayVN()
  const current = quarterOfDate(today)
  const wanted = String(getQuery(event).quarter || '')
  const quarter = isQuarter(wanted) ? wanted : current

  const rows = await loadEnrollmentCourses(event, domain)
  // Luôn có sẵn 3 năm trước tới 2 năm sau (giống ô tìm quý ở Create Course), cộng các quý cũ hơn đang có khóa
  const range = buildQuarterOptions(`${Number(today.slice(0, 4)) - 3}${today.slice(4)}`, 20)
  const quarters = [...new Set([...range, ...rows.map(courseQuarter).filter(Boolean)])].sort().reverse()
  const picked = rows.filter((r) => courseQuarter(r) === quarter)
  const stats = picked.length ? await rpcOrThrow(event, 'course_stats', { p_course_ids: picked.map((r) => r.id) }) : {}

  return {
    quarter,
    quarters,
    courses: picked.map((r) => ({
      id: Number(r.id),
      courseName: r.course_name,
      subject: r.subject || '',
      lecturer: (Array.isArray(r.obj_lecturer) ? r.obj_lecturer[0]?.name : '') || '',
      students: Number(stats?.[r.id]?.students || 0),
      locked: !!r.grade_locked,
    })),
  }
})
