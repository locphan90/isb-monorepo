// Đổi status bản ghi PREMBA. body: { id, action }  action = 'accept' | 'on_board' | 'reject'.
// Cần quyền menu admission-pre-offer + nút tương ứng. DB chỉ đổi khi status hiện tại thuộc `from` (không ghi đè nếu người khác vừa đổi).
import { PRE_OFFER_BUTTONS } from '~/data/schemas/preOffer'
import { PREMBA_TRANSITIONS } from '~/data/schemas/studentStatus'

const ACTION_BUTTON = {
  accept: PRE_OFFER_BUTTONS.ACCEPT,
  on_board: PRE_OFFER_BUTTONS.ON_BOARD,
  reject: PRE_OFFER_BUTTONS.REJECT,
}

export default defineEventHandler(async (event) => {
  const body = (await readBody(event)) || {}
  const action = String(body.action ?? '')
  const button = ACTION_BUTTON[action]
  if (!button) throw createError({ statusCode: 400, statusMessage: 'INVALID_BODY' })

  await requirePreOfferAccess(event, button)
  const row = await loadPreOfferRow(event, body.id, button)
  const { from, to } = PREMBA_TRANSITIONS[action]
  const res = await rpcOrThrow(event, 'set_student_status', { p_id: row.id, p_from: from, p_to: to })
  return { ok: true, i_status: res?.i_status ?? to }
})
