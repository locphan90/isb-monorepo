// Repository: nơi DUY NHẤT gọi API đăng ký PRE-MBA của phía sinh viên (/api/premba/*).
// Trình duyệt không chạm Supabase: server đọc email từ session rồi dùng service role.

const MESSAGES = {
  PREMBA_NOT_INVITED: 'This Google account has not been sent a PRE-MBA registration link. Please contact ISB Admission.',
  PREMBA_LOCKED: 'Your application is already being processed, so it can no longer be changed. Please contact ISB Admission.',
  FORBIDDEN: 'Please sign in again.',
  INVALID_BODY: 'Invalid data.',
  INVALID_VALUE: 'Some information is not valid. Please check the form.',
  STUDENT_DUPLICATED: 'Could not create your registration. Please try again.',
}

// Lỗi từ server -> Error có câu thông báo ngắn cho giao diện. `code` giữ lại để giao diện xử lý (đăng nhập lại, khóa form...).
const toError = (e) => {
  const text = [e?.data?.statusMessage, e?.statusMessage].filter(Boolean).join(' | ')
  const code = Object.keys(MESSAGES).find((c) => text.includes(c))
  let message = 'Something went wrong. Please try again.'
  if (code) message = MESSAGES[code]
  else if (e?.data?.statusMessage?.startsWith('INVALID:')) message = e.data.statusMessage.slice(8).trim()
  const err = new Error(message)
  err.code = code ?? null
  err.status = e?.statusCode ?? e?.status ?? null
  return err
}

const call = async (fn) => {
  try {
    return await fn()
  } catch (e) {
    throw toError(e)
  }
}

export const prembaRegistrationRepository = {
  // -> { mssv, i_status, locked, profile }  (mssv / i_status = null khi chưa nộp form lần nào)
  async getMyRegistration() {
    const res = await call(() => $fetch('/api/premba/me'))
    return res.registration
  },

  // profile: { [jsonKey]: 'chuỗi' } (data/transformers/prembaApplicant.js: formToApplicantPayload) -> { mssv, i_status, created }
  async submit(profile) {
    const res = await call(() => $fetch('/api/premba/register', { method: 'POST', body: { profile } }))
    return res.result
  },
}
