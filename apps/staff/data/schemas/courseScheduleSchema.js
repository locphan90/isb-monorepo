// Khai báo lịch học theo khóa (chỉ khai báo, không có logic).
// File này dùng cả ở trình duyệt lẫn server nên không import gì từ Vue/Nuxt.

export const COURSE_SCHEDULE_MENU_KEY = 'academic-course-schedule' // khớp key trong config/menu.js
export const COURSE_SCHEDULE_BUTTONS = { SAVE: 'save', ROOM_REPORT: 'room_report' }

// Giới hạn dữ liệu (server kiểm tra lại các giới hạn này)
export const SCHEDULE_ROOM_MAX = 50
export const SCHEDULE_NOTE_MAX = 500
export const SCHEDULE_MAX_CHANGES_PER_SAVE = 400
export const BOOKER_NAME_MAX = 100
export const BOOKER_PHONE_MAX = 30
export const BOOKER_EMAIL_MAX = 150
export const ROOM_REPORT_MAX_DAYS = 366 // khoảng ngày tối đa của báo cáo đăng ký phòng (server kiểm tra lại)

// Thứ trong tuần theo thứ tự hiển thị (Thứ hai trước). `day` = Date.getUTCDay() (0 = Chủ nhật)
export const WEEKDAYS = [
  { day: 1, short: 'Mon', label: 'Monday' },
  { day: 2, short: 'Tue', label: 'Tuesday' },
  { day: 3, short: 'Wed', label: 'Wednesday' },
  { day: 4, short: 'Thu', label: 'Thursday' },
  { day: 5, short: 'Fri', label: 'Friday' },
  { day: 6, short: 'Sat', label: 'Saturday' },
  { day: 0, short: 'Sun', label: 'Sunday' },
]

// Một buổi học trong form: date = 'YYYY-MM-DD', start/end = 'HH:MM' hoặc ''
export const emptySession = (date) => ({
  date,
  start: '',
  end: '',
  room: '',
  lecturerEmail: '',
  note: '',
})
