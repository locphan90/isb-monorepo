// Chỉ phiên sinh viên (role = 'student') mới vào được các trang trong app này; còn lại về /login.
// Người đăng ký PRE-MBA (role = 'premba': được gửi link nhưng chưa là sinh viên) chỉ vào được trang đăng ký.
// Lưu ý: đây chỉ là điều hướng. Bảo mật thật nằm ở API server (requireStudentSession / requireApplicantSession).
const PUBLIC_ROUTES = ['/login']
const PREMBA_ROUTE = '/premba-register'

export default defineNuxtRouteMiddleware((to) => {
  if (PUBLIC_ROUTES.includes(to.path)) return

  const { loggedIn, user } = useUserSession()
  if (!loggedIn.value) return navigateTo('/login')

  const role = user.value?.role
  if (role === 'premba') {
    return to.path === PREMBA_ROUTE ? undefined : navigateTo(PREMBA_ROUTE)
  }
  if (role === 'student') {
    // Trang đăng ký PRE-MBA chỉ mở cho sinh viên có tên trong danh sách được gửi link
    if (to.path === PREMBA_ROUTE && !user.value?.prembaInvite) return navigateTo('/profile')
    // Chưa chọn domain thì phải chọn trước
    if (to.path !== '/select-domain' && to.path !== PREMBA_ROUTE && typeof user.value?.domain !== 'string') {
      return navigateTo('/select-domain')
    }
    return
  }
  return navigateTo('/login')
})
