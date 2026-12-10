// Repository: nơi DUY NHẤT gọi API lịch học (server kiểm tra quyền menu/nút, trình duyệt không chạm bảng lịch)
export const courseScheduleRepository = {
  // { today, courses: [{ id, courseName, subject, startDate, endDate, status, sessionCount, lecturers }] }
  async getCourses(includePast) {
    return await $fetch('/api/course-schedule/courses', { query: { includePast: includePast ? '1' : '0' } })
  },

  // { course, sessions, rooms, lecturers }
  async getSchedule(courseId) {
    return await $fetch('/api/course-schedule', { query: { courseId } })
  },

  // payload: { courseId, upserts, deletes } -> { sessions }
  async save(payload) {
    return await $fetch('/api/course-schedule/save', { method: 'POST', body: payload })
  },

  // Báo cáo đăng ký phòng của mọi khóa trong khoảng ngày (from, to = 'YYYY-MM-DD'); booker = { booker, phone, email } -> Blob .xlsx
  async roomReport(from, to, booker = {}) {
    return await $fetch('/api/course-schedule/room-report', { method: 'POST', body: { from, to, ...booker }, responseType: 'blob' })
  },
}
