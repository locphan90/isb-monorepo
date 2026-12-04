// Xử lý chung cho API Corporate Rate / License Fee (hai form cùng cấu trúc, khác kind).
// Domain lấy từ tbl_misc (USERS.obj_json.Domain), không tin domain client gửi lên (resolveSubjectDomain).
import { PERIOD_RATE_BUTTONS } from '~/data/schemas/periodRateSchema'
import { validatePeriodRateForm, toPeriodRatePayload } from '~/data/transformers/periodRateTransformer'

// GET: danh sách của domain đang chọn (?domain=...). Cần quyền menu.
export const listPeriodRates = async (event, kind) => {
  const { email } = await requireAdminAccess(event, kind.menuKey)
  const domain = await resolveSubjectDomain(event, email, getQuery(event).domain)
  const rates = await rpcOrThrow(event, 'list_period_rates', { p_cat: kind.cat, p_domain: domain })
  return { domain, rates: rates ?? [] }
}

// POST: thêm một giai đoạn. body: { domain, rateType, rate, validFrom, validThru }. Cần quyền nút save.
export const createPeriodRate = async (event, kind) => {
  const { email } = await requireAdminAccess(event, kind.menuKey, PERIOD_RATE_BUTTONS.SAVE)
  const body = (await readBody(event)) || {}
  const domain = await resolveSubjectDomain(event, email, body.domain)

  const err = validatePeriodRateForm(kind, body)
  if (err) throwInvalid(err)

  const rate = await rpcOrThrow(event, 'create_period_rate', {
    p_cat: kind.cat, p_domain: domain, p_obj: toPeriodRatePayload(body), p_user: email,
  })
  return { rate }
}

// POST: xóa mềm một giai đoạn. body: { domain, id }. Cần quyền nút delete.
export const deletePeriodRate = async (event, kind) => {
  const { email } = await requireAdminAccess(event, kind.menuKey, PERIOD_RATE_BUTTONS.DELETE)
  const body = (await readBody(event)) || {}
  const domain = await resolveSubjectDomain(event, email, body.domain)
  await rpcOrThrow(event, 'delete_period_rate', {
    p_cat: kind.cat, p_domain: domain, p_id: parseSubjectId(body.id), p_user: email,
  })
  return { ok: true }
}
