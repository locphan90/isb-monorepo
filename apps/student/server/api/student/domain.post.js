// Chọn / đổi domain. body: { domain }. Chỉ nhận domain thật sự có hồ sơ của email trong session.
export default defineEventHandler(async (event) => {
  const user = await requireStudentAccount(event)
  const { domain } = (await readBody(event)) || {}
  const records = await rpcOrThrow(event, 'list_student_domains', { p_email: user.email })
  const matches = records.filter((r) => r.domain === domain)
  if (!matches.length) throw createError({ statusCode: 403, statusMessage: 'DOMAIN_NOT_ALLOWED' })
  if (matches.length > 1) throw createError({ statusCode: 409, statusMessage: 'EMAIL_DUPLICATED' })
  const account = { ...user, domains: [...new Set(records.map((r) => r.domain))] }
  await signInDomain(event, account, matches[0])
  return { ok: true }
})
