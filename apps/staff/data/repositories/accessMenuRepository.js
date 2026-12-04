// Access management > Access Menu: mọi thao tác đi qua server (/api/access-menu), server kiểm tra quyền menu 'access-menu',
// loại user SYS / SYSADMIN và các menu System / Access management. Trình duyệt không gọi Supabase.

const MESSAGES = {
  USER_NOT_FOUND: 'User not found. Please reload.',
  FORBIDDEN: 'You do not have permission to manage this user.',
  INVALID_BODY: 'Invalid data.',
}

// Lỗi từ server -> câu thông báo ngắn cho snackbar
const toError = (e) => {
  const text = [e?.data?.statusMessage, e?.statusMessage].filter(Boolean).join(' | ')
  const code = Object.keys(MESSAGES).find((c) => text.includes(c))
  if (code) return new Error(MESSAGES[code])
  if (e?.data?.statusMessage?.startsWith('INVALID:')) return new Error(e.data.statusMessage.slice(8).trim())
  return new Error('Something went wrong. Please try again.')
}

const call = async (fn) => {
  try {
    return await fn()
  } catch (e) {
    throw toError(e)
  }
}

// => { users }: user không phải SYS / SYSADMIN và cùng domain với người dùng trang (SYS / SYSADMIN thấy hết);
// arr_json chỉ còn PERMISSIONS (đã bỏ các menu bị loại)
export async function fetchUsers() {
  const { users } = await call(() => $fetch('/api/access-menu'))
  return { users: users ?? [] }
}

// Role và Domain không sửa được ở trang này (server giữ nguyên); chỉ gửi tên và quyền
export async function updateUser(id, { name, permissions }) {
  await call(() => $fetch('/api/access-menu/update', { method: 'POST', body: { id, name, permissions } }))
}

export async function retireUser(id) {
  await call(() => $fetch('/api/access-menu/retire', { method: 'POST', body: { id } }))
}
