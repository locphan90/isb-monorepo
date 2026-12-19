// Gửi link đăng ký PRE-MBA cho MỘT hoặc NHIỀU email. body: { email: 'a@x.com; b@y.com' } (ngăn cách bằng ; , khoảng trắng hoặc xuống dòng, tối đa 20).
// Cần quyền menu admission-pre-offer + nút Send registration link.
// Trả { results: [{ email, status: 'sent' | 'already' | 'failed', sentAt?, registered?, error? }] } theo thứ tự nhập.
// Mỗi email chỉ được gửi MỘT lần: đã gửi rồi thì status 'already' (không gửi lại); một email lỗi không chặn các email còn lại.
// Một email: (1) ghi lời mời vào tbl_premba_invite (chỉ mục duy nhất giữ chỗ, hai người cùng bấm không gửi hai lần),
//            (2) gửi email, (3) gửi lỗi thì hủy lời mời để gửi lại được. Người nhận đăng nhập Google bằng đúng email này ở site sinh viên.
// Email sai định dạng / vượt giới hạn: từ chối cả lượt TRƯỚC khi gửi bất kỳ email nào.
import { PRE_OFFER_BUTTONS, PREMBA_REGISTER_PATH, PRE_OFFER_INVITE_BATCH_MAX } from '~/data/schemas/preOffer'
import { parseInviteEmails, normalizeStudentSiteUrl } from '~/data/transformers/preOffer'

const inviteOne = async (event, { email, link, domain, by }) => {
  const invite = await rpcOrThrow(event, 'premba_invite_create', { p_email: email, p_domain: domain, p_by: by })
  if (!invite?.created) {
    return { email, status: 'already', sentAt: invite?.sent_at ?? null, registered: invite?.registered === true }
  }

  try {
    await sendSystemMail({
      to: email,
      subject: 'ISB PRE-MBA registration',
      html: `
        <p>Dear applicant,</p>
        <p>Thank you for your interest in the ISB PRE-MBA program. Please complete your registration using the link below:</p>
        <p><a href="${escapeHtml(link)}">${escapeHtml(link)}</a></p>
        <p>Sign in with Google using <strong>this email address (${escapeHtml(email)})</strong>. You can sign in again later to update your information.</p>
        <p>Best regards,<br>ISB Admission</p>`,
    })
  } catch (e) {
    await useSupabaseAdmin(event).rpc('premba_invite_cancel', { p_email: email })
    throw e
  }
  return { email, status: 'sent' }
}

export default defineEventHandler(async (event) => {
  const access = await requirePreOfferAccess(event, PRE_OFFER_BUTTONS.SEND_LINK)
  const body = (await readBody(event)) || {}

  const { emails, invalid } = parseInviteEmails(body.email)
  if (invalid.length) throwInvalid(`Email is not valid: ${invalid[0].slice(0, 60)}`)
  if (!emails.length) throwInvalid('Please enter an email address.')
  if (emails.length > PRE_OFFER_INVITE_BATCH_MAX) throwInvalid(`Please send at most ${PRE_OFFER_INVITE_BATCH_MAX} emails at a time.`)

  // Địa chỉ site sinh viên: kiểm tra TRƯỚC khi ghi lời mời để thiếu cấu hình không để lại lời mời "đã gửi" mà chưa có mail nào
  const base = normalizeStudentSiteUrl(useRuntimeConfig(event).studentSiteUrl)
  if (!base) throw createError({ statusCode: 500, statusMessage: 'STUDENT_SITE_URL_MISSING' })
  const link = `${base}${PREMBA_REGISTER_PATH}`
  const domain = await selectedDomain(event)

  const results = []
  for (const email of emails) {
    try {
      results.push(await inviteOne(event, { email, link, domain, by: access.email }))
    } catch (e) {
      // Thiếu cấu hình mail thì email nào cũng lỗi như nhau: báo lỗi chung luôn
      if (e?.statusMessage === 'MAIL_NOT_CONFIGURED') throw e
      results.push({ email, status: 'failed', error: e?.statusMessage || 'ERROR' })
    }
  }
  return { results }
})
