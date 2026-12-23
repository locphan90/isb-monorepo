// Đăng xuất ở một tab thì các tab khác của cùng trang web cũng về trang login.
import { SIGN_OUT_EVENT_KEY } from '../composables/useSignOut'

export default defineNuxtPlugin(() => {
  window.addEventListener('storage', (e) => {
    if (e.key === SIGN_OUT_EVENT_KEY && e.newValue && window.location.pathname !== '/login') {
      window.location.replace('/login')
    }
  })
})
