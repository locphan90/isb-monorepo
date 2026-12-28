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

// Phiên sinh viên, chưa cần đã chọn domain (dùng cho màn chọn domain)
export const requireStudentAccount = async (event) => {
  const { user } = await requireUserSession(event)
  if (user?.role !== 'student' || !user?.email) {
    throw createError({ statusCode: 403, statusMessage: 'FORBIDDEN' })
  }
  return user
}

// Phiên sinh viên đã chọn domain: mọi truy vấn sau đó chỉ thấy hồ sơ của domain này
export const requireStudentSession = async (event) => {
  const user = await requireStudentAccount(event)
  if (typeof user.domain !== 'string') throw createError({ statusCode: 409, statusMessage: 'DOMAIN_REQUIRED' })
  event.context.studentDomain = user.domain
  return user
}
