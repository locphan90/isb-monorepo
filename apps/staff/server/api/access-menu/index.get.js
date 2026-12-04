// Danh sách user cho trang Access Menu: bỏ user Rank SYS / SYSADMIN; người không phải SYS / SYSADMIN chỉ thấy user
// có domain trùng domain của mình. Chỉ trả PERMISSIONS (đã bỏ System / Access management).
// Cần quyền menu Access Menu.
import { ACCESS_MENU_KEY } from '~/data/schemas/accessMenuSchema'
import {
  filterManageableUsers,
  filterUsersInScope,
  stripExcludedPermissions,
} from '~/data/transformers/accessMenu'

export default defineEventHandler(async (event) => {
  const access = await requireAdminAccess(event, ACCESS_MENU_KEY)
  const scope = await accessMenuScope(event, access)
  const excluded = accessMenuExcludedKeys()
  const rows = (await rpcOrThrow(event, 'admin_list_users')) ?? []
  const visible = filterUsersInScope(filterManageableUsers(rows), scope)
  const users = visible.map((row) => ({
    id: row.id,
    email: row.email,
    i_status: row.i_status,
    obj_json: row.obj_json,
    arr_json: { PERMISSIONS: stripExcludedPermissions(row.arr_json?.PERMISSIONS, excluded) },
  }))
  return { users }
})
