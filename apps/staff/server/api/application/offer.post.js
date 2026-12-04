// File Excel Offer (mẫu Offer_ApplicationID_TenSV.xlsx). body: { id }. Quyền: menu Admission + nút print_offer.
// In xong, hồ sơ đang Prospect tự chuyển sang Offered (OFFER_SETS_STATUS ở studentStatus.js); Offered / Accepted in lại không đổi status.
import { APPLICATION_BUTTONS } from '~/data/schemas/applicationForm'
import { buildOfferModel } from '~/data/transformers/applicationDocs'
import { APPLICATION_TRANSITIONS, APPLICATION_STATUS, OFFER_SETS_STATUS } from '~/data/schemas/studentStatus'

export default defineEventHandler(async (event) => {
  await requireApplicationAccess(event, APPLICATION_BUTTONS.OFFER)
  const body = (await readBody(event)) || {}
  const row = await loadApplicationRow(event, body.id, APPLICATION_BUTTONS.OFFER)

  const model = buildOfferModel(row.mssv, row.obj_json, todayVietnam())
  const file = await buildOfferWorkbook(model, await loadApplicationTemplate('offer'))

  // Đổi status SAU khi dựng file thành công (lỗi dựng file thì hồ sơ vẫn là Prospect)
  if (OFFER_SETS_STATUS && row.i_status === APPLICATION_STATUS.PROSPECT) {
    const { from, to } = APPLICATION_TRANSITIONS.offered
    try {
      await rpcOrThrow(event, 'set_student_status', { p_id: row.id, p_from: from, p_to: to })
    } catch (e) {
      if (e?.statusMessage !== 'STUDENT_NOT_FOUND') throw e // người khác vừa đổi status: vẫn trả file
    }
  }
  return sendXlsx(event, file, model.fileName)
})
