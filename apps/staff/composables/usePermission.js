
const SUPER_ADMIN_RANKS = ['SYS', 'SYSADMIN']
export function usePermission() {
  const userStore = useUserStore()
  const { user } = storeToRefs(userStore)
  const { settingsCache } = useStudentProfileSettings()

  const isSuperAdmin = computed(() => SUPER_ADMIN_RANKS.includes(user.value?.rank))

  // menuKey = null/undefined  -> luôn cho phép (dùng cho mục `public: true`,
  // việc này đã được xử lý ở nơi gọi, nhưng để an toàn vẫn cho qua ở đây)
  function canMenu(menuKey) {
    if (!menuKey) return true
    if (isSuperAdmin.value) return true
    return user.value?.permissions?.[menuKey]?.menu === true
  }

  function canButton(menuKey, btnKey) {
    if (isSuperAdmin.value) return true
    return user.value?.permissions?.[menuKey]?.buttons?.[btnKey] === true
  }

  // Cấu hình THEO MENU / phòng ban (không theo user) — xem useStudentProfileSettings.js.
  // Áp dụng cho MỌI người dùng, kể cả SYS / SYSADMIN: menu chưa tick nhóm nào thì nhóm đó không hiện.
  // (Muốn xem đủ dữ liệu: tick đủ nhóm cho menu đó ở System > Student Data Display.)
  function canField(menuKey, fieldGroupKey) {
    return settingsCache.value?.[menuKey]?.[fieldGroupKey] === true
  }

  return { canMenu, canButton, canField, isSuperAdmin }
}
