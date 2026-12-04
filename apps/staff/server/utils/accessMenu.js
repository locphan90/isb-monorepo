// Tiện ích cho API Access Menu. Mọi kiểm tra làm ở SERVER, không tin trình duyệt.
import { menuItems } from '~/config/menu.js'
import { EXCLUDED_MENU_ROOTS } from '~/data/schemas/accessMenuSchema'
import { excludedMenuKeys, isManageableUser, isUserInScope } from '~/data/transformers/accessMenu'

// Các key menu (và menu con) không được cấp / thu hồi ở Access Menu: System, Access management
export const accessMenuExcludedKeys = () => excludedMenuKeys(menuItems, EXCLUDED_MENU_ROOTS)

// Phạm vi domain của người gọi, lấy ở SERVER theo email trong session: null = SYS / SYSADMIN (thấy hết),
// còn lại = các domain của chính họ (người chưa có domain -> mảng rỗng -> không thấy user nào).
export const accessMenuScope = async (event, access) =>
  access.isSuper ? null : await loadUserDomains(event, access.email)

// Tìm user theo id trong danh sách của DB. Không có -> 404; user SYS / SYSADMIN hoặc ngoài domain của người gọi -> 403.
export const loadManageableUser = async (event, id, scope) => {
  const users = (await rpcOrThrow(event, 'admin_list_users')) ?? []
  const target = users.find((u) => Number(u.id) === id)
  if (!target) throw createError({ statusCode: 404, statusMessage: 'USER_NOT_FOUND' })
  if (!isManageableUser(target) || !isUserInScope(target, scope)) {
    throw createError({ statusCode: 403, statusMessage: 'FORBIDDEN' })
  }
  return target
}
