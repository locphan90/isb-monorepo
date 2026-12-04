// Sửa TÊN + quyền menu/nút của user. body: { id, name, permissions }
// Role (Rank) và Domain chỉ đọc: server giữ nguyên giá trị đang có trong DB, bỏ qua mọi giá trị client gửi lên.
// Server tự kiểm tra: không sửa user SYS / SYSADMIN, không sửa user ngoài domain của người gọi (trừ SYS / SYSADMIN),
// không cấp/thu hồi System và Access management (giữ nguyên quyền các menu đó đang có). Quy tắc phân cấp còn lại
// do DB kiểm tra (không tự sửa chính mình...) như User Manager.
import { ACCESS_MENU_KEY } from '~/data/schemas/accessMenuSchema'
import { mergePermissions } from '~/data/transformers/accessMenu'

export default defineEventHandler(async (event) => {
  const access = await requireAdminAccess(event, ACCESS_MENU_KEY)
  const body = (await readBody(event)) || {}

  const id = parseSubjectId(body.id)
  const scope = await accessMenuScope(event, access)
  const target = await loadManageableUser(event, id, scope)

  const name = String(body.name ?? '').trim()
  if (name.length > 100) throwInvalid('Name is too long.')
  const role = {
    Name: name,
    Rank: String(target.obj_json?.Rank ?? ''),
    Domain: String(target.obj_json?.Domain ?? ''),
  }

  const permissions = mergePermissions(
    target.arr_json?.PERMISSIONS,
    parsePermissions(body.permissions),
    accessMenuExcludedKeys(),
  )

  await rpcOrThrow(event, 'admin_update_user', {
    p_id: id,
    p_role: role,
    p_permissions: permissions,
    p_actor: access.email,
    p_actor_super: access.isSuper,
  })
  return { ok: true }
})
