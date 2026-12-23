// Repository: nơi DUY NHẤT gọi API Rate (server kiểm tra quyền menu/nút và domain của user)
export const eapRateRepository = {
  // { domain, rates: [{ id, objJson }] }
  async list(domain) {
    return await $fetch('/api/eap-rate', { query: { domain } })
  },
  async create(domain, form) {
    return await $fetch('/api/eap-rate/create', { method: 'POST', body: { domain, ...form } })
  },
  async remove(domain, id) {
    return await $fetch('/api/eap-rate/delete', { method: 'POST', body: { domain, id } })
  },
}
