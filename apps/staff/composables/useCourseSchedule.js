// Lớp mỏng gọi repository; lỗi được đổi thành Error có câu thông báo để page hiện snackbar
import { courseScheduleRepository as repo } from '~/data/repositories/courseScheduleRepository'
import { scheduleErrorMessage, isUnauthorized } from '~/data/transformers/courseScheduleTransformer'

export const useCourseSchedule = () => {
  const wrap = async (fn) => {
    try {
      return await fn()
    } catch (e) {
      const err = new Error(scheduleErrorMessage(e))
      err.unauthorized = isUnauthorized(e)
      throw err
    }
  }

  return {
    fetchCourses: (includePast) => wrap(() => repo.getCourses(includePast)),
    fetchSchedule: (course) => wrap(() => repo.getSchedule(course)),
    saveSchedule: (payload) => wrap(() => repo.save(payload)),
    // Tải file Excel đăng ký phòng học trong khoảng ngày; tên file do trình duyệt đặt
    downloadRoomReport: async (courseId, from, to, fileName, booker = {}) => {
      const blob = await wrap(() => repo.roomReport(courseId, from, to, booker))
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = fileName
      document.body.appendChild(a)
      a.click()
      a.remove()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
    },
  }
}
