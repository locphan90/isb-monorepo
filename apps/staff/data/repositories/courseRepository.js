// Nơi DUY NHẤT gọi dữ liệu khóa học / môn học cho Create Course và Course Schedule
// data/ không được Nuxt tự quét nên phải import tay
// Mọi thao tác đi qua server (/api/course*): trình duyệt không còn đọc / ghi tbl_subject, tbl_course bằng anon key.

// Môn học theo domain đang đăng nhập (kèm program: cùng mã môn có thể có ở nhiều program). => [{ subj_code, prg, obj_json }]
// Cần quyền menu Create Course hoặc Course Schedule; server không trả học phí
export async function fetchSubjectsByDomain(domain) {
  const res = await $fetch('/api/course/subjects', { query: { domain } })
  return res?.subjects || []
}

// Tên các khóa đang dùng bắt đầu bằng một tiền tố (để xem trước số thứ tự tiếp theo; DB mới là nơi chốt số). => string[]
export async function fetchCourseNamesByPrefix(prefix) {
  const res = await $fetch('/api/course/names', { query: { prefix } })
  return res?.names || []
}

// Các Rate hợp lệ cho (môn, quý): tra theo loại môn của môn học; có thể nhiều Rate (giai đoạn được phép trùng nhau).
// => { subjectType, rates: [{ id, subjectType, rate, validFrom, validThru }] } (rates rỗng nếu chưa có Rate)
export async function fetchCourseRates({ domain, prg, subjCode, quarter }) {
  return await $fetch('/api/course/rates', { query: { domain, prg, subjCode, quarter } })
}

// Các Rate hợp lệ của một khóa đã có (cùng loại môn + quý như form tạo khóa) cho hộp thoại Edit.
// => { subjectType, quarter, rates: [{ id, subjectType, rate, validFrom, validThru }] } (rates rỗng nếu không suy ra được loại môn / quý)
export async function fetchCourseEditRates(courseId, domain) {
  return await $fetch('/api/course/edit-rates', { query: { id: courseId, domain } })
}

// Danh sách email PIC của domain (tbl_misc cat = 'PIC'), qua server vì có kiểm tra quyền menu. => string[] (rỗng nếu domain chưa khai PIC)
export async function fetchCoursePics(domain) {
  const res = await $fetch('/api/course/pic', { query: { domain } })
  return res?.emails || []
}

// Danh sách khóa của domain (mặc định chỉ khóa chưa kết thúc; includePast = true để xem cả khóa cũ). => { today, courses: [...] }
export async function fetchCourseListViaApi(domain, includePast) {
  return await $fetch('/api/course/list', { query: { domain, ...(includePast ? { includePast: '1' } : {}) } })
}

// Sửa khóa (hệ số, PIC, giảng viên) qua server. => { course }
export async function updateCourseViaApi(payload) {
  return await $fetch('/api/course/update', { method: 'POST', body: payload })
}

// Tạo khóa qua server (kiểm tra quyền menu, domain, môn học; DB cấp số thứ tự và tra Rate). => { course: { id, courseName, rate, rates, pic, picSaved, detailsSaved } }
export async function createCourseViaApi(payload) {
  return await $fetch('/api/course/create', { method: 'POST', body: payload })
}

// Import điểm từ file MarkSheet (.xlsx) đã nhập tay cho khóa courseId. Sai khóa thì server từ chối, không ghi gì.
// => { courseName, total, updated, blank, skipped: [{ row, mssv, reason }] }
export async function importCourseGradesViaApi(courseId, file) {
  const body = new FormData()
  body.append('course_id', String(courseId))
  body.append('file', file)
  return await $fetch('/api/course/import-grades', { method: 'POST', body })
}

// Xóa khóa chưa có học viên
export async function deleteCourseViaApi(id, domain) {
  return await $fetch('/api/course/delete', { method: 'POST', body: { id, domain } })
}
// Add Cost: danh sách giảng viên + chi phí, và thêm / sửa / xóa
export async function fetchCourseCosts(id, domain) {
  return await $fetch('/api/course/costs', { query: { id, domain } })
}
export async function changeCourseCost(body) {
  return await $fetch('/api/course/costs', { method: 'POST', body })
}
// Khóa điểm
export async function fetchCourseLocks(id, domain) {
  return await $fetch('/api/course/locks', { query: { id, domain } })
}
export async function setCourseLocks(body) {
  return await $fetch('/api/course/locks', { method: 'POST', body })
}

// File Excel Progress của một quý (Blob)
export const downloadCourseProgress = (domain, quarter) =>
  $fetch('/api/course/progress-export', { method: 'POST', body: { domain, quarter }, responseType: 'blob' })
