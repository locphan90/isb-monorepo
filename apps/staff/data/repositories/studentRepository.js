// Hồ sơ sinh viên: mọi thao tác đi qua server (/api/students*). Server kiểm tra quyền menu / nút của phòng ban, lọc dữ liệu theo nhóm
// trường phòng ban được phép và kiểm tra dữ liệu gửi lên; trình duyệt không còn đọc / ghi tbl_student bằng anon key.
// menuKey = menu (phòng ban) của trang đang dùng, ví dụ 'registrar-student-list'.

const MESSAGES = {
  STUDENT_DUPLICATED: 'A student with this MSSV already exists.',
  STUDENT_NOT_FOUND: 'Student not found. It may have been deleted. Please reload.',
  FORBIDDEN: 'You do not have permission to do this.',
  INVALID_BODY: 'Invalid data.',
  APPLICATION_STATUS_NOT_ALLOWED: 'This application is not in a status that allows this action. Please reload the list.',
  APPLICATION_FOLDER_NOT_CONFIGURED: 'The Google Drive folder for this domain is not set up yet (StudentDoc in packages/core/config/domains.js).',
  DOMAIN_NOT_ALLOWED: 'You do not have access to the domain of this application.',
  TEMPLATE_MISSING: 'The Excel template is missing on the server.',
  FOLDER_FUNCTION_UNREACHABLE: 'Could not reach the Google Drive service. Please try again.',
  FOLDER_FUNCTION_FAILED: 'Could not create the Google Drive folder. Please try again.',
  INVALID_STUDENT_ID: 'ApplicationID cannot be used as a folder name (letters, digits, "_" and "-" only).',
  INVALID_FULL_NAME: 'The name is missing or too long for a folder name.',
}

// Lỗi từ server -> Error có câu thông báo ngắn cho giao diện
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

// { data: [{ id, mssv, status, obj_json }], count } — obj_json chỉ gồm các nhóm trường phòng ban được xem
// statuses: mảng status cần lấy (rỗng = mọi status trong phạm vi của menu); applicationsOnly: chỉ hồ sơ application (nhóm 5)
export async function fetchStudentList({ search = '', page = 1, pageSize = 20, menuKey, statuses = [], applicationsOnly = false, filter = '' } = {}) {
  const query = { menuKey, search, page, pageSize }
  if (statuses.length) query.statuses = statuses.join(',')
  if (applicationsOnly) query.applicationsOnly = 1
  if (filter) query.filter = filter
  const res = await call(() => $fetch('/api/students', { query }))
  return { data: res.data ?? [], count: res.count ?? 0 }
}

// { id, mssv, obj_json, status } hoặc null nếu không có sinh viên này
export async function fetchStudentByMssv(mssv, menuKey) {
  try {
    return await $fetch(`/api/students/${encodeURIComponent(mssv)}`, { query: { menuKey } })
  } catch (e) {
    if (e?.statusCode === 404 || e?.data?.statusMessage === 'STUDENT_NOT_FOUND') return null
    throw toError(e)
  }
}

// Tạo sinh viên mới (cần quyền menu Add Student). domain = domain đang chọn; server xác nhận lại theo user
export async function createStudent(mssv, objJson, domain = null) {
  const res = await call(() => $fetch('/api/students/create', { method: 'POST', body: { mssv, objJson, domain } }))
  return res.student
}

// Chỉ các nhóm trường phòng ban được phép mới được ghi; trường không gửi lên giữ nguyên
export async function updateStudent(id, objJson, menuKey) {
  await call(() => $fetch('/api/students/update', { method: 'POST', body: { menuKey, id, objJson } }))
}

// Xóa sinh viên - cập nhật status = 0-DELETED (retire)
export async function retireStudent(id, menuKey) {
  await call(() => $fetch('/api/students/retire', { method: 'POST', body: { menuKey, id } }))
}

// ── Hồ sơ application (menu Admission) — mọi hàm nhận id của bản ghi tbl_student ──

// Hồ sơ đầy đủ mọi trường cho form Edit Application -> { id, mssv, status, obj_json }
export async function fetchApplication(id) {
  return await call(() => $fetch('/api/application/detail', { query: { id } }))
}

export async function updateApplication(id, objJson) {
  await call(() => $fetch('/api/application/update', { method: 'POST', body: { id, objJson } }))
}

// action = 'reject' | 'back_to_prospect' -> status mới
export async function changeApplicationStatus(id, action) {
  const res = await call(() => $fetch('/api/application/status', { method: 'POST', body: { id, action } }))
  return res.status
}

// Tạo / tìm folder Drive của application -> { studentFolderId, folderUrl }
export async function getApplicationFolder(id) {
  return await call(() => $fetch('/api/application/folder', { method: 'POST', body: { id } }))
}

// kind = 'feedback' | 'offer' -> { blob, fileName } (tên file do server đặt)
export async function downloadApplicationFile(kind, id) {
  const res = await call(() => $fetch.raw(`/api/application/${kind}`, { method: 'POST', body: { id }, responseType: 'blob' }))
  const disposition = res.headers.get('content-disposition') || ''
  const fileName = /filename="([^"]+)"/.exec(disposition)?.[1] || `${kind}.xlsx`
  return { blob: res._data, fileName }
}

// Offered -> sinh viên chính thức: đổi ApplicationID thành MSSV thật, ghi Class, lưu ApplicationID cũ vào obj_json -> { id, mssv, status }
export async function convertApplicationToStudent(id, mssv, klass) {
  return await call(() => $fetch('/api/application/convert', { method: 'POST', body: { id, mssv, klass } }))
}

// Import lại sinh viên MBA từ file hệ thống cũ. apply = false: chỉ xem trước.
export async function importMbaStudents(file, apply = false) {
  const body = new FormData()
  body.append('file', file)
  if (apply) body.append('apply', '1')
  return await call(() => $fetch('/api/students/import-mba', { method: 'POST', body }))
}

export async function fetchStatusHistory(id, menuKey) {
  return await call(() => $fetch('/api/students/status-history', { query: { id, menuKey } }))
}

export async function changeStudentStatus(id, input, menuKey) {
  return await call(() => $fetch('/api/students/change-status', { method: 'POST', body: { ...input, id, menuKey } }))
}
