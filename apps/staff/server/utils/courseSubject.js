// Tên môn đầy đủ (tbl_subject.obj_json.SubjName) của một khóa: mã môn là phần đầu của tên khóa (<mã môn>_Q...);
// không tìm thấy thì dùng cột subject của khóa. domains: các domain của user (rỗng thì không tra tbl_subject).
// Dùng cho file Exam list và báo cáo bảng điểm (Grades).
export const loadCourseSubjectName = async (event, course, domains, tag = 'course') => {
  if (domains?.length) {
    const { data, error } = await useSupabaseAdmin(event)
      .from('tbl_subject')
      .select('subj_code, obj_json')
      .in('domain', domains)
    if (error) {
      console.error(`[${tag}] subject query failed:`, error.message)
      throw createError({ statusCode: 500, statusMessage: 'DB_ERROR' })
    }
    const row = (data || []).find((r) => r.subj_code && String(course.courseName || '').startsWith(`${r.subj_code}_Q`))
    const name = String(row?.obj_json?.SubjName || '').trim()
    if (name) return name
  }
  return course.subject || ''
}
