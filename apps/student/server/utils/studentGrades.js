// server/utils/studentGrades.js (app sinh viên)
// Điểm của CHÍNH sinh viên đang đăng nhập, đọc từ tbl_grade. MSSV luôn lấy từ session (email -> get_student_self), không nhận từ client.
// Cấu trúc obj_json của tbl_grade: { Q, Grade, objResult: { A1, A2, A3, A4, Mdl, Coef, MonRetake } }.
// Chỉ trả những gì sinh viên cần xem (khóa, môn, A1..A4, tổng, Grade): không trả Mdl / Coef / MonRetake hay JSON thô.
import { ACTIVE_OR_NULL_FILTER } from '#core/data/schemas/recordStatus'

const SCORE_RE = /^-?\d+(\.\d+)?$/

// Điểm có thể là số hoặc chuỗi trong JSON: chỉ nhận giá trị đúng dạng số, giá trị lạ / trống -> null (không làm hỏng cả bảng điểm)
export const toScore = (v) => {
  if (v === null || v === undefined) return null
  const t = String(v).trim()
  return SCORE_RE.test(t) ? Number(t) : null
}

// CourseTotal = A1 + A2 + A3 + A4 (ô trống tính 0; cả 4 ô trống thì null). Làm tròn 6 số lẻ để bỏ sai số số thực (vd 73.63000000000001).
export const courseTotal = (scores) => {
  if (scores.every((s) => s === null)) return null
  return Number(scores.reduce((sum, s) => sum + (s ?? 0), 0).toFixed(6))
}

// gradeRows: dòng tbl_grade đang dùng; courses: dòng tbl_course tương ứng.
// Sắp theo ngày bắt đầu khóa tăng dần (khóa không có ngày xếp cuối), cùng ngày thì theo id dòng điểm.
// Dòng điểm của khóa không còn trong tbl_course vẫn hiện, courseName / subject để trống.
export const buildGradeRows = (gradeRows, courses) => {
  const byId = new Map((courses || []).map((c) => [Number(c.id), c]))
  const rows = (gradeRows || []).map((g) => {
    const c = byId.get(Number(g.course_id))
    const r = g.obj_json?.objResult || {}
    const all = [r.A1, r.A2, r.A3, r.A4, r.A5, r.A6, r.A7, r.A8, r.A9].map(toScore)
    const [a1, a2, a3, a4, a5, a6, a7, a8] = all
    return {
      id: g.id,
      courseName: String(c?.course_name ?? '').trim(),
      subject: String(c?.subject ?? '').trim(),
      a1, a2, a3, a4, a5, a6, a7, a8,
      total: courseTotal(all),
      grade: String(g.obj_json?.Grade ?? '').trim(),
      _start: c?.start_date ? String(c.start_date) : null,
    }
  })
  rows.sort((x, y) => {
    if (x._start !== y._start) {
      if (x._start === null) return 1
      if (y._start === null) return -1
      return x._start < y._start ? -1 : 1
    }
    return x.id - y.id
  })
  return rows.map(({ _start, ...row }) => row)
}

// Đọc điểm của một MSSV: tbl_grade (i_status 0 hoặc null) + tbl_course để lấy tên khóa / môn
export const loadStudentGrades = async (event, mssv, domain) => {
  const db = useSupabaseAdmin(event)
  const fail = (what, error) => {
    console.error(`[student-grades] ${what} query failed:`, error.message)
    throw createError({ statusCode: 500, statusMessage: 'DB_ERROR' })
  }

  const { data: gradeRows, error } = await db
    .from('tbl_grade')
    .select('id, course_id, obj_json')
    .eq('mssv', mssv)
    .eq('domain', domain)
    .or(ACTIVE_OR_NULL_FILTER)
    .order('id', { ascending: true })
  if (error) fail('grade', error)

  const ids = [...new Set((gradeRows || []).map((g) => Number(g.course_id)).filter(Number.isSafeInteger))]
  let courses = []
  if (ids.length) {
    const res = await db.from('tbl_course').select('id, course_name, subject, start_date').in('id', ids)
    if (res.error) fail('course', res.error)
    courses = res.data || []
  }
  return buildGradeRows(gradeRows, courses)
}
