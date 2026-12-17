// Dữ liệu sinh viên (tbl_student.domain) theo domain ĐANG CHỌN ở header.
// Trình duyệt ghi domain đang chọn vào cookie `isb_domain` (stores/user.js); server chỉ nhận nếu user có domain đó,
// ngược lại dùng domain đầu tiên của user (giống header). Bản ghi chưa có domain không thuộc domain nào.
import { requireStaffSession } from './authGuards'
import { loadUserDomains } from './adminAccess'

export const selectedDomain = async (event) => {
  const { email } = await requireStaffSession(event)
  const domains = await loadUserDomains(event, email)
  if (!domains.length) throw createError({ statusCode: 403, statusMessage: 'DOMAIN_NOT_ALLOWED' })
  const want = String(getCookie(event, 'isb_domain') || '').trim()
  return domains.includes(want) ? want : domains[0]
}

const norm = (d) => String(d ?? '').trim().toUpperCase()

// row = { id, domain? } — bản ghi khác domain đang chọn coi như không tồn tại (404).
// get_student (theo mssv) không trả domain nên tra thêm theo id.
export const assertStudentDomain = async (event, row) => {
  let domain = row?.domain
  if (domain === undefined) {
    const { data, error } = await useSupabaseAdmin(event).from('tbl_student').select('domain').eq('id', row.id).maybeSingle()
    if (error) {
      console.error('[student-domain] query failed:', error.message)
      throw createError({ statusCode: 500, statusMessage: 'DB_ERROR' })
    }
    domain = data?.domain
  }
  if (norm(domain) !== norm(await selectedDomain(event))) {
    throw createError({ statusCode: 404, statusMessage: 'STUDENT_NOT_FOUND' })
  }
}
