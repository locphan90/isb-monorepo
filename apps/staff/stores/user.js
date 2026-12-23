import { defineStore } from 'pinia'
import { arrDomain } from '~/utils/globals'
import { parseDomainList } from '~/config/menu.js'

// Cookie để server biết domain đang chọn (lọc tbl_student). Ghi thẳng document.cookie để có ngay trước các lần tải lại dữ liệu.
const writeDomainCookie = (domain) => {
  if (import.meta.client) document.cookie = `isb_domain=${encodeURIComponent(domain)}; path=/; max-age=2592000; samesite=lax`
}

export const useUserStore = defineStore('user', () => {
  const savedDomain = useCookie('isb_domain', { readonly: true })
  // Đọc hồ sơ qua /api/me (server dùng service role). requestFetch chuyển tiếp cookie session khi render phía server.
  const requestFetch = useRequestFetch()
  const { user: sessionUser } = useUserSession()
  const signOut = useSignOut()

  const user = ref({
    email: '',
    name: '',
    rank: '',
    domain: '',
    domains: [],
    domainInfo: null, // holds full domain details including LogoISP.png
    rights: [],
    permissions: {},
    isLoggedIn: false
  })

  async function fetchUserProfile(email) {
    if (!email) {
      resetUser()
      return
    }

    try {
      // Chỉ trả dữ liệu của chính email trong session; user đã bị khóa / không có trong danh sách -> lỗi 403 -> reset
      const data = await requestFetch('/api/me')

      const role = data?.user_role || {}
      const isbApp = data?.user_right?.ISB_APP
      const rightsList = isbApp
        ? Object.entries(isbApp).filter(([, v]) => v === true).map(([k]) => k)
        : []

      // PERMISSIONS drives menu/button visibility via usePermission().canMenu/canButton
      const permissions = data?.user_right?.PERMISSIONS || {}

      // Cắt khoảng trắng: "MBA, EAP" phải ra 'EAP' chứ không phải ' EAP' (nếu không, luật domain của menu so sai)
      const domains = parseDomainList(role.Domain)
      // Giữ domain đang chọn (kể cả sau F5) nếu user vẫn có domain đó
      const wanted = user.value.domain || savedDomain.value
      const current = domains.includes(wanted) ? wanted : (domains[0] || '')
      writeDomainCookie(current)
      const domainObj = arrDomain.find(d => d.domain === current) || null

      user.value = {
        email,
        name: role.Name || email.split('@')[0],
        rank: role.Rank || '',
        domain: current,
        domains,
        domainInfo: domainObj,
        rights: rightsList,
        //thêm phần permissions để lấy quyền truy cập menu/button
        permissions,
        isLoggedIn: true
      }
    } catch (e){
      console.log (e.message)
      resetUser()
    }
  }

  function resetUser() {
    user.value = {
      email: '',
      name: '',
      rank: '',
      domain: '',
      domainInfo: null,
      rights: [],
      permissions: {},
      isLoggedIn: false
    }
  }

  async function logout() {
    await signOut() // xóa session + cookie rồi tải lại trang login
  }

  const hasRight = (right) => right === null || user.value.rights.includes(right)

  watch(() => sessionUser.value?.email, (newEmail) => {
    fetchUserProfile(newEmail)
  }, { immediate: true })

  function setDomain(newDomain) {
    writeDomainCookie(newDomain)
    user.value.domain = newDomain
    user.value.domainInfo = arrDomain.find(d => d.domain === newDomain) || null
  }

  return {
    user,
    hasRight,
    logout,
    fetchUserProfile,
    setDomain
  }
})