// Kiểm tra tối thiểu khi khai báo một báo cáo (thiếu trường bắt buộc thì lỗi ngay lúc khởi động, không đợi tới lúc có người mở).
// Tách riêng khỏi index.js để các file báo cáo import được mà không bị vòng import.
export const defineReport = (def) => {
  // menuKey chỉ bắt buộc khi báo cáo không tự kiểm quyền bằng `authorize`
  const required = def?.authorize ? ['key', 'title', 'sql'] : ['key', 'menuKey', 'title', 'sql']
  for (const f of required) {
    if (!def?.[f] || typeof def[f] !== 'string') throw new Error(`Report definition is missing "${f}"`)
  }
  if (def.authorize && typeof def.authorize !== 'function') throw new Error('Report "authorize" must be a function')
  return def
}
