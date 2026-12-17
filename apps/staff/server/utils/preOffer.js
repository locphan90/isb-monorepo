// Tiện ích cho các API của Pre-Offer Manager (Admission > Pre-Offer Manager): kiểm quyền nút + nạp bản ghi + kiểm status.
// Mọi API: (1) kiểm quyền menu admission-pre-offer + nút của action, (2) nạp bản ghi từ DB theo id (không tin dữ liệu client),
// (3) chỉ chạy khi status hiện tại cho phép action đó (data/schemas/preOffer.js, `statuses`).
import { PRE_OFFER_MENU_KEY, getPreOfferAction, preOfferActionAllowedForStatus } from '~/data/schemas/preOffer'
import { isPrembaStatus } from '~/data/schemas/studentStatus'

export const requirePreOfferAccess = async (event, buttonKey = null) => {
  if (buttonKey && !getPreOfferAction(buttonKey)) {
    throw createError({ statusCode: 403, statusMessage: 'ACTION_NOT_AVAILABLE_FOR_MENU' })
  }
  return await requireAdminAccess(event, PRE_OFFER_MENU_KEY, buttonKey)
}

// Bản ghi { id, mssv, i_status, domain, obj_json (đủ mọi nhóm) } — 404 nếu không có, 409 nếu không phải bản ghi PREMBA
// hoặc status hiện tại không cho phép action này.
export const loadPreOfferRow = async (event, id, buttonKey) => {
  const row = await rpcOrThrow(event, 'get_student_by_id', { p_id: parseSubjectId(id) })
  if (!row) throw createError({ statusCode: 404, statusMessage: 'STUDENT_NOT_FOUND' })
  await assertStudentDomain(event, row)
  if (!isPrembaStatus(row.i_status) || !preOfferActionAllowedForStatus(buttonKey, row.i_status)) {
    throw createError({ statusCode: 409, statusMessage: 'PRE_OFFER_STATUS_NOT_ALLOWED' })
  }
  return row
}
