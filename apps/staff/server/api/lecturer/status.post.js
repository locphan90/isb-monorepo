// Đổi trạng thái giảng viên (chỉ đổi i_status, không sửa hồ sơ). body: { id, action: 'retire' | 'activate' | 'delete' }
//   retire: Active -> Retired;  activate: Retired -> Active;  delete: Active / Retired -> Deleted (xóa mềm)
// Quyền: menu Lecturer Profile + nút `delete` (cho delete) hoặc `retire` (cho retire và activate). Người thao tác lấy từ session.
import { LECTURER_MENU_KEY, LECTURER_STATUS, LECTURER_BUTTONS } from '~/data/schemas/lecturerSchema'
import { selectedDomain } from '../../utils/studentDomain'

const ACTIONS = {
  retire: { status: LECTURER_STATUS.RETIRED, button: LECTURER_BUTTONS.RETIRE },
  activate: { status: LECTURER_STATUS.ACTIVE, button: LECTURER_BUTTONS.RETIRE },
  delete: { status: LECTURER_STATUS.DELETED, button: LECTURER_BUTTONS.DELETE },
}

export default defineEventHandler(async (event) => {
  const body = await readBody(event)
  const rule = Object.hasOwn(ACTIONS, body?.action) ? ACTIONS[body.action] : null
  const id = Number(body?.id)
  if (!rule || !Number.isSafeInteger(id) || id <= 0) throw createError({ statusCode: 400, statusMessage: 'INVALID_BODY' })

  const { email: user } = await requireAdminAccess(event, LECTURER_MENU_KEY, rule.button)
  await assertLecturerDomain(event, id, await selectedDomain(event))
  return await rpcOrThrow(event, 'set_lecturer_status', { p_id: id, p_status: rule.status, p_user: user })
})
