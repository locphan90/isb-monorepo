// Dùng chung cho /api/enrollment/*: kiểm tra quyền, lấy domain đang chọn (không tin domain client gửi) và id khóa
import { ENROLLMENT_MENU_KEY } from '~/data/schemas/enrollmentSchema'
import { selectedDomain } from './studentDomain'

export const enrollmentContext = async (event, button) => {
  const { email } = await requireAdminAccess(event, ENROLLMENT_MENU_KEY, button)
  return { email, domain: await selectedDomain(event) }
}

export const enrollmentCourseId = (value) => {
  const id = Number(value)
  if (!Number.isSafeInteger(id) || id <= 0) throwInvalid('Invalid course.')
  return id
}

// select('*'): cột obj_json của tbl_course không phải DB nào cũng có (giống progress-export).
// Supabase trả tối đa 1000 dòng một lần nên đọc theo trang.
export const loadEnrollmentCourses = async (event, domain) => {
  const all = []
  for (let from = 0; ; from += 1000) {
    const { data, error } = await useSupabaseAdmin(event)
      .from('tbl_course')
      .select('*')
      .eq('domain', domain)
      .in('i_status', [1, 2])
      .order('course_name')
      .order('id')
      .range(from, from + 999)
    if (error) {
      console.error('[enrollment] course query failed:', error.message)
      throw createError({ statusCode: 500, statusMessage: 'DB_ERROR' })
    }
    all.push(...data)
    if (data.length < 1000) return all
  }
}
