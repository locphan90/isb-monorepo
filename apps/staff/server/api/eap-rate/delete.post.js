// Xóa mềm Rate. body: { domain, id }
import { EAP_RATE_MENU_KEY, RATE_BUTTONS } from '~/data/schemas/eapRateSchema'

export default defineEventHandler(async (event) => {
  const { email } = await requireAdminAccess(event, EAP_RATE_MENU_KEY, RATE_BUTTONS.DELETE)
  const body = (await readBody(event)) || {}
  const domain = await resolveSubjectDomain(event, email, body.domain)
  await rpcOrThrow(event, 'delete_rate', { p_domain: domain, p_id: parseSubjectId(body.id), p_user: email })
  return { ok: true }
})
