// Sửa bản ghi PREMBA. body: { id, objJson }. Cần quyền menu admission-pre-offer + nút Edit.
// Chỉ ghi các trường của form Edit PRE-MBA Application; PreID (MSSV) và status không đổi ở đây. Dữ liệu khác (vd GDoc) giữ nguyên.
import { sanitizeStudentPatch } from '~/data/transformers/studentJson'
import { pickPreOfferPatch } from '~/data/transformers/preOffer'
import { PRE_OFFER_BUTTONS, PRE_OFFER_GROUP_KEYS } from '~/data/schemas/preOffer'

export default defineEventHandler(async (event) => {
  await requirePreOfferAccess(event, PRE_OFFER_BUTTONS.EDIT)
  const body = (await readBody(event)) || {}
  const row = await loadPreOfferRow(event, body.id, PRE_OFFER_BUTTONS.EDIT)

  const input = pickPreOfferPatch(body.objJson)
  const patch = sanitizeOrThrow(() => sanitizeStudentPatch(input, PRE_OFFER_GROUP_KEYS, row.obj_json))
  const name = patch.objProfile?.FullName
  if (name !== undefined && !String(name ?? '').trim()) throwInvalid('Please enter the name.')

  if (Object.keys(patch).length) await rpcOrThrow(event, 'update_student', { p_id: row.id, p_patch: patch })
  return { ok: true }
})
