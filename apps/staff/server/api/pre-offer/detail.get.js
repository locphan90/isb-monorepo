// Bản ghi PREMBA cho form Edit PRE-MBA Application. ?id=  Cần quyền menu admission-pre-offer + nút Edit.
// Chỉ trả nhóm objProfile (các trường của form) và PreMBA.
import { filterStudentJson } from '~/data/transformers/studentJson'
import { PRE_OFFER_BUTTONS, PRE_OFFER_GROUP_KEYS } from '~/data/schemas/preOffer'

export default defineEventHandler(async (event) => {
  await requirePreOfferAccess(event, PRE_OFFER_BUTTONS.EDIT)
  const row = await loadPreOfferRow(event, getQuery(event).id, PRE_OFFER_BUTTONS.EDIT)
  return { id: row.id, mssv: row.mssv, i_status: row.i_status, obj_json: filterStudentJson(row.obj_json, PRE_OFFER_GROUP_KEYS) }
})
