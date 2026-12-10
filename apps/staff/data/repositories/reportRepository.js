// Repository: nơi DUY NHẤT gọi API báo cáo dùng chung (server kiểm tra quyền menu/nút và dữ liệu của từng báo cáo)
export const reportRepository = {
  // report: mã báo cáo đã khai ở server (vd 'course-students'); params: tham số của báo cáo (vd { course_id: 12 })
  // -> { report, defaults: { header, footer, fileName }, rows, truncated }
  async run(report, params = {}) {
    return await $fetch('/api/report/run', { method: 'POST', body: { report, params } })
  },

  // File Excel "List for exam" của khóa (courseId, groups = số nhóm) -> Blob .xlsx
  async courseExamList(courseId, groups) {
    return await $fetch('/api/course/exam-list', { method: 'POST', body: { course_id: courseId, groups }, responseType: 'blob' })
  },

  // File Excel "MarkSheet" của khóa (courseId) -> Blob .xlsx
  async courseMarkSheet(courseId) {
    return await $fetch('/api/course/mark-sheet', { method: 'POST', body: { course_id: courseId }, responseType: 'blob' })
  },

  // File Excel "Danh sách sinh viên" của khóa (courseId) -> Blob .xlsx
  async courseStudentList(courseId) {
    return await $fetch('/api/course/students-export', { method: 'POST', body: { course_id: courseId }, responseType: 'blob' })
  },
}
