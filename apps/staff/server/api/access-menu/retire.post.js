// Khóa (retire) user. body: { id }. Không áp dụng cho user SYS / SYSADMIN hoặc user ngoài domain của người gọi
// (trừ SYS / SYSADMIN). Phân cấp còn lại do DB kiểm tra.
import { ACCESS_MENU_KEY } from '~/data/schemas/accessMenuSchema'

export default defineEventHandler(async (event) => {
  const access = await requireAdminAccess(event, ACCESS_MENU_KEY)
  const body = (await readBody(event)) || {}
  const id = parseSubjectId(body.id)
  await loadManageableUser(event, id, await accessMenuScope(event, access))
  await rpcOrThrow(event, 'admin_retire_user', { p_id: id, p_actor: access.email, p_actor_super: access.isSuper })
  return { ok: true }
})
