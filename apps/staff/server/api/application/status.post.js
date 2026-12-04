// Đổi status hồ sơ application. body: { id, action }  action = 'reject' | 'back_to_prospect'.
// Cần quyền menu Admission + nút tương ứng. DB chỉ đổi khi status hiện tại thuộc `from` (không ghi đè nếu người khác vừa đổi).
import { APPLICATION_BUTTONS } from '~/data/schemas/applicationForm'
import { APPLICATION_TRANSITIONS } from '~/data/schemas/studentStatus'

const ACTION_BUTTON = { reject: APPLICATION_BUTTONS.REJECT, back_to_prospect: APPLICATION_BUTTONS.BACK_TO_PROSPECT }

export default defineEventHandler(async (event) => {
  const body = (await readBody(event)) || {}
  const action = String(body.action ?? '')
  const button = ACTION_BUTTON[action]
  if (!button) throw createError({ statusCode: 400, statusMessage: 'INVALID_BODY' })

  await requireApplicationAccess(event, button)
  const row = await loadApplicationRow(event, body.id, button)
  const { from, to } = APPLICATION_TRANSITIONS[action]
  const res = await rpcOrThrow(event, 'set_student_status', { p_id: row.id, p_from: from, p_to: to })
  return { ok: true, i_status: res?.i_status ?? to }
})
