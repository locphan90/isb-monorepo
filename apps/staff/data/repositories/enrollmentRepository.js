// Gọi /api/enrollment/* (domain do server lấy theo user đang đăng nhập)
const api = '/api/enrollment'

export const enrollmentRepository = {
  courses: (quarter) => $fetch(`${api}/courses`, { query: { quarter } }),
  students: async (courseId) => (await $fetch(`${api}/students`, { query: { courseId } })).students,
  failed: async (courseId) => (await $fetch(`${api}/candidates`, { query: { courseId } })).students,
  find: async (mssv) => (await $fetch(`${api}/candidates`, { query: { mssv } })).students,
  klasses: async () => (await $fetch(`${api}/candidates`, { query: { klasses: 1 } })).klasses,
  add: (body) => $fetch(`${api}/add`, { method: 'POST', body }),
  remove: (courseId, mssv) => $fetch(`${api}/remove`, { method: 'POST', body: { courseId, mssv } }),
  fail: (courseId, mssv) => $fetch(`${api}/fail`, { method: 'POST', body: { courseId, mssv } }),
  exportList: (courseId) => $fetch(`${api}/export`, { query: { courseId }, responseType: 'blob' }),
}
