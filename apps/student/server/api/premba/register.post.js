// Người đăng ký nộp / cập nhật form PRE-MBA. body: { profile: { FullName, DOB, ... } }
// Lần đầu: tạo bản ghi PREMBA (MSSV = PRE_ + 6 chữ cái hoa, status 30). Các lần sau: cập nhật, cho tới khi staff xử lý hồ sơ (PREMBA_LOCKED).
// Email lấy từ session (không nhận từ client); chỉ nhận đúng các khóa của form, DB kiểm tra lại từng giá trị.
import { pickApplicantProfile, validateApplicantPayload } from '#core/data/transformers/prembaApplicant'

export default defineEventHandler(async (event) => {
  const user = await requireApplicantSession(event)
  const body = await readBody(event)
  if (!body || typeof body.profile !== 'object' || body.profile === null || Array.isArray(body.profile)) {
    throw createError({ statusCode: 400, statusMessage: 'INVALID_BODY' })
  }

  const profile = pickApplicantProfile(body.profile)
  const problem = validateApplicantPayload(profile)
  if (problem) throw createError({ statusCode: 400, statusMessage: `INVALID: ${problem}` })

  const result = await rpcOrThrow(event, 'premba_submit_registration', { p_email: user.email, p_profile: profile })
  return { result }
})
