// Link Google Drive của bản ghi PREMBA, lấy từ GDoc trong objProfile của obj_json (tbl_student). body: { id }
// Cần quyền menu admission-pre-offer + nút Google Drive. Không tạo folder mới: chưa có GDoc thì báo lỗi.
import { PRE_OFFER_BUTTONS } from '~/data/schemas/preOffer'
import { driveLinkFromGDoc } from '~/data/transformers/preOffer'

export default defineEventHandler(async (event) => {
  await requirePreOfferAccess(event, PRE_OFFER_BUTTONS.DRIVE)
  const body = (await readBody(event)) || {}
  const row = await loadPreOfferRow(event, body.id, PRE_OFFER_BUTTONS.DRIVE)

  const folderUrl = driveLinkFromGDoc(row.obj_json?.objProfile?.GDoc)
  if (!folderUrl) throw createError({ statusCode: 404, statusMessage: 'PRE_OFFER_NO_GDOC' })
  return { folderUrl }
})
