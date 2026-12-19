// Trạng thái đăng ký PRE-MBA của CHÍNH người đăng nhập (email lấy từ session). Không có lời mời -> 403 PREMBA_NOT_INVITED.
// Trả { registration: { mssv, i_status, locked, profile } } — profile chỉ gồm các trường người đăng ký được thấy / sửa + email.
export default defineEventHandler(async (event) => {
  const user = await requireApplicantSession(event)
  const registration = await rpcOrThrow(event, 'premba_get_registration', { p_email: user.email })
  return { registration }
})
