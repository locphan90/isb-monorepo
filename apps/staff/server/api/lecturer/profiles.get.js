// Danh sách giảng viên cho lưới Lecturer Profile (Active + Retired): id, email, full_name, highest_degree, i_status, phone_no, id_no, nationality, major.
// Có CCCD nên cần quyền menu Lecturer Profile (khác /api/lecturer chỉ trả phần nhẹ cho ô chọn giảng viên).
import { LECTURER_MENU_KEY } from '~/data/schemas/lecturerSchema'
import { selectedDomain } from '../../utils/studentDomain'

export default defineEventHandler(async (event) => {
  await requireAdminAccess(event, LECTURER_MENU_KEY)
  // Chỉ giảng viên của domain đang chọn ở header
  const ids = await loadLecturerIdsInDomain(event, await selectedDomain(event))
  const rows = (await rpcOrThrow(event, 'list_lecturer_profiles')) ?? []
  return rows.filter((r) => ids.has(Number(r.id)))
})
