import { legacyMenuPaths, menuRedirectForDomain } from '~/config/menu.js'

const PUBLIC_ROUTES = ['/login']
export default defineNuxtRouteMiddleware(async (to) => {
  if (PUBLIC_ROUTES.includes(to.path)) return

  const { loggedIn, user: sessionUser } = useUserSession()
  if (!loggedIn.value) {
    return navigateTo('/login')
  }
  const userStore = useUserStore()
  if (!userStore.user.isLoggedIn || userStore.user.email !== sessionUser.value?.email) {
    await userStore.fetchUserProfile(sessionUser.value?.email)
  }

  // Link / bookmark của trang đã đổi tên (vd Course-Create -> MBA-Create-Course)
  const renamed = legacyMenuPaths[to.path]
  if (renamed) return navigateTo(renamed, { replace: true })

  // Trang chỉ dành cho domain khác (gõ thẳng URL): chuyển sang trang cùng tên của domain hiện tại, hoặc về Dashboard.
  // Chỉ để UI đúng; dữ liệu vẫn do server kiểm tra domain của user.
  const redirect = menuRedirectForDomain(to.path, userStore.user.domain)
  if (redirect && redirect !== to.path) return navigateTo(redirect, { replace: true })
})