// Danh sách giảng viên cho lưới Lecturer Profile (Active + Retired): id, email, full_name, highest_degree, i_status, phone_no, id_no, nationality, major.
// Có CCCD nên cần quyền menu Lecturer Profile (khác /api/lecturer chỉ trả phần nhẹ cho ô chọn giảng viên).
import { LECTURER_MENU_KEY } from '~/data/schemas/lecturerSchema'

export default defineEventHandler(async (event) => {
  await requireAdminAccess(event, LECTURER_MENU_KEY)
  return (await rpcOrThrow(event, 'list_lecturer_profiles')) ?? []
})
