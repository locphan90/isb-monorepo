// Hàm thuần cho trang Access Menu (không Vue, không Supabase): lọc user, giới hạn theo domain, xử lý cây quyền.
// Dùng cả ở trình duyệt (trang) lẫn server (API kiểm tra lại, không tin dữ liệu từ trình duyệt).
import { ADMIN_RANKS } from '../schemas/accessMenuSchema.js'

const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v)

// ── user ────────────────────────────────────────────────────────────────────
export const isAdminRank = (rank) => ADMIN_RANKS.includes(String(rank ?? '').trim().toUpperCase())

// user là dòng { id, email, i_status, obj_json, arr_json }
export const isManageableUser = (user) => !isAdminRank(user?.obj_json?.Rank)

// Bỏ user có Rank SYS / SYSADMIN
export const filterManageableUsers = (users) => (Array.isArray(users) ? users : []).filter(isManageableUser)

// ── domain ──────────────────────────────────────────────────────────────────
// 'EAP, ISP' -> ['EAP', 'ISP']
export const splitDomains = (value) =>
  String(value ?? '').split(',').map((d) => d.trim()).filter(Boolean)

// Phạm vi domain của người dùng trang: scope = null (SYS / SYSADMIN, thấy hết) hoặc mảng domain của chính họ.
// Non-super chỉ thấy user có ÍT NHẤT MỘT domain trùng; user chưa có domain thì không thấy.
export const isUserInScope = (user, scope) => {
  if (scope === null || scope === undefined) return true
  const mine = new Set(scope)
  return splitDomains(user?.obj_json?.Domain).some((d) => mine.has(d))
}

export const filterUsersInScope = (users, scope) => (users || []).filter((u) => isUserInScope(u, scope))

// ── cây quyền ───────────────────────────────────────────────────────────────
// Tất cả key của một node menu và menu con của nó
const collectKeys = (node, out) => {
  out.add(node.key)
  for (const child of node.children || []) collectKeys(child, out)
  return out
}

// Tập key của các nhóm menu bị loại (cả menu con). menuItems là mảng trong config/menu.js
export const excludedMenuKeys = (menuItems, rootKeys) => {
  const out = new Set()
  for (const node of menuItems || []) if (rootKeys.includes(node.key)) collectKeys(node, out)
  return out
}

// Bỏ các key bị loại khỏi cây quyền { [menuKey]: { menu, buttons } }
export const stripExcludedPermissions = (permissions, excluded) => {
  const out = {}
  if (!isObject(permissions)) return out
  for (const [key, entry] of Object.entries(permissions)) if (!excluded.has(key)) out[key] = entry
  return out
}

// Cây quyền để ghi xuống DB: lấy phần client gửi (bỏ mọi key bị loại) + GIỮ NGUYÊN các key bị loại
// đang có sẵn của user. Nhờ vậy lưu ở Access Menu không làm mất quyền System / Access management đã được SYS cấp,
// và client không tự cấp thêm được các quyền đó.
export const mergePermissions = (existing, submitted, excluded) => {
  const merged = stripExcludedPermissions(submitted, excluded)
  if (isObject(existing)) {
    for (const [key, entry] of Object.entries(existing)) if (excluded.has(key)) merged[key] = entry
  }
  return merged
}
