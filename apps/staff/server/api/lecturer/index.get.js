// Danh sách giảng viên đang hoạt động CỦA MỘT DOMAIN (phần nhẹ: id, email, full_name, type) cho ô chọn giảng viên ở Create Course.
// query: { domain } - server kiểm tra user có domain đó. Hồ sơ đầy đủ ở [id].get.js.
import { STATUS } from '#core/data/schemas/recordStatus'

export default defineEventHandler(async (event) => {
  const { email } = await requireStaffSession(event)
  const domain = await resolveSubjectDomain(event, email, getQuery(event).domain)

  const { data, error } = await useSupabaseAdmin(event)
    .from('tbl_lecturer')
    .select('id, email, full_name, type')
    .eq('i_status', STATUS.ACTIVE)
    .eq('domain', domain)
    .order('full_name')
    .order('id')
    .limit(1000)
  if (error) {
    console.error('[lecturer] list failed:', error.message)
    throw createError({ statusCode: 500, statusMessage: 'DB_ERROR' })
  }
  return data || []
})
