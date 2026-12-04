// Repository: nơi DUY NHẤT gọi API Corporate Rate / License Fee (server kiểm tra quyền menu/nút và domain của user).
// kind: một mục của PERIOD_RATE_KINDS (apiBase chọn /api/corporate-rate hoặc /api/license-fee)
export const periodRateRepository = {
  // { domain, rates: [{ id, objJson }] }
  async list(kind, domain) {
    return await $fetch(`/api/${kind.apiBase}`, { query: { domain } })
  },
  async create(kind, domain, form) {
    return await $fetch(`/api/${kind.apiBase}/create`, { method: 'POST', body: { domain, ...form } })
  },
  async remove(kind, domain, id) {
    return await $fetch(`/api/${kind.apiBase}/delete`, { method: 'POST', body: { domain, id } })
  },
}
