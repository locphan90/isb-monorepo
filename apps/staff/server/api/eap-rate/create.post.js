// Thêm Rate. body: { domain, subjectType, rate, validFrom, validThru }. Domain được server xác nhận theo user.
import { EAP_RATE_MENU_KEY, RATE_BUTTONS } from '~/data/schemas/eapRateSchema'
import { validateRateForm, toRatePayload } from '~/data/transformers/eapRateTransformer'

export default defineEventHandler(async (event) => {
  const { email } = await requireAdminAccess(event, EAP_RATE_MENU_KEY, RATE_BUTTONS.SAVE)
  const body = (await readBody(event)) || {}
  const domain = await resolveSubjectDomain(event, email, body.domain)

  const err = validateRateForm(body)
  if (err) throwInvalid(err)

  const rate = await rpcOrThrow(event, 'create_rate', {
    p_domain: domain, p_obj: toRatePayload(body), p_user: email,
  })
  return { rate }
})
