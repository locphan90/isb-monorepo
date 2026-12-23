// Đăng xuất dùng chung cho app staff và student: xóa cookie session, xóa cookie của app, rồi TẢI LẠI trang login
// (tải lại cả trang để bỏ hết dữ liệu người cũ còn trong bộ nhớ: Pinia, useState).
export const SIGN_OUT_EVENT_KEY = 'isb_signed_out' // tab khác nghe key này (plugins/signOutSync.client.js)

// Cookie do app tự ghi (cookie session là HttpOnly, chỉ server xóa được qua clear())
const APP_COOKIES = ['isb_domain', 'wsu_auth_token']

export const useSignOut = () => {
  const { clear } = useUserSession()
  const snackbar = useSnackbarStore()

  return async () => {
    if (!import.meta.client) return navigateTo('/login')
    try {
      await clear() // DELETE /api/_auth/session
    } catch (e) {
      // Chưa xóa được session thì không giả vờ đã đăng xuất
      console.error('[sign out]', e?.message || e)
      snackbar.trigger({ message: 'Sign out failed. Check your connection and try again.', color: 'error' })
      return
    }
    for (const name of APP_COOKIES) document.cookie = `${name}=; path=/; max-age=0; samesite=lax`
    try {
      localStorage.setItem(SIGN_OUT_EVENT_KEY, String(Date.now()))
    } catch { /* trình duyệt chặn lưu: tab khác sẽ nhận 401 ở lần gọi server kế tiếp */ }
    window.location.replace('/login')
  }
}
