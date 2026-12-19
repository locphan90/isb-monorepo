// server/utils/authGuards.js (app sinh viên)
// Mọi danh tính lấy từ session (cookie đã ký), không nhận từ client.

// Phiên được dùng form đăng ký PRE-MBA: sinh viên (role = 'student') hoặc người đăng ký chưa là sinh viên (role = 'premba').
// Việc email có lời mời hay không do DB kiểm tra ở từng lần gọi (hàm premba_*), không tin cờ trong session.
export const requireApplicantSession = async (event) => {
  const { user } = await requireUserSession(event)
  if (!['student', 'premba'].includes(user?.role) || !user?.email) {
    throw createError({ statusCode: 403, statusMessage: 'FORBIDDEN' })
  }
  return user
}

// Chỉ phiên sinh viên (role = 'student')
export const requireStudentSession = async (event) => {
  const { user } = await requireUserSession(event)
  if (user?.role !== 'student' || !user?.email) {
    throw createError({ statusCode: 403, statusMessage: 'FORBIDDEN' })
  }
  return user
}
