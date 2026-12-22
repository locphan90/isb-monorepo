// Repository: nơi DUY NHẤT gọi API hồ sơ giảng viên (bảng tbl_lecturer).
// Trình duyệt không chạm bảng: server kiểm tra quyền rồi gọi hàm SQL bằng service role.
export const lecturerRepository = {
  // Giảng viên đang hoạt động của một domain, chỉ phần nhẹ (id, email, full_name, type) -> dùng cho ô chọn
  async list(domain) {
    return await $fetch('/api/lecturer', { query: { domain } })
  },

  // Hồ sơ đầy đủ một giảng viên (gồm dữ liệu nhạy cảm) -> { id, email, full_name, type, ..., obj_json }
  async get(id) {
    return await $fetch(`/api/lecturer/${id}`)
  },

  // Danh sách cho lưới Lecturer Profile (Active + Retired) -> [{ id, email, full_name, highest_degree, i_status, phone_no, id_no, nationality, major }]
  async listProfiles() {
    return await $fetch('/api/lecturer/profiles')
  },

  // Đổi trạng thái: action = 'retire' | 'activate' | 'delete' (xóa mềm) -> { id, i_status }
  async setStatus(id, action) {
    return await $fetch('/api/lecturer/status', { method: 'POST', body: { id, action } })
  },

  // payload: { id?, email, fullName, type, highestDegree, contractStart, contractEnd, objJson } -> { id }
  async save(payload) {
    return await $fetch('/api/lecturer/save', { method: 'POST', body: payload })
  },

  // File xuất từ bảng MBA_Lecturer (.xlsx / .csv) -> { total, created, skipped: [{ row, name, reason }] }
  async importFile(file) {
    const body = new FormData()
    body.append('file', file)
    return await $fetch('/api/lecturer/import', { method: 'POST', body })
  }
}
