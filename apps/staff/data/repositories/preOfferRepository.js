// Pre-Offer Manager (Admission): mọi thao tác đi qua server (/api/pre-offer*). Server kiểm tra quyền menu / nút,
// status hiện tại của bản ghi và dữ liệu gửi lên; trình duyệt không đọc / ghi tbl_student bằng anon key.
// Mọi hàm nhận id của bản ghi tbl_student.

const MESSAGES = {
  STUDENT_NOT_FOUND: 'Record not found. It may have been deleted. Please reload.',
  FORBIDDEN: 'You do not have permission to do this.',
  ACTION_NOT_AVAILABLE_FOR_MENU: 'You do not have permission to do this.',
  INVALID_BODY: 'Invalid data.',
  PRE_OFFER_STATUS_NOT_ALLOWED: 'This record is not in a status that allows this action. Please reload the list.',
  PRE_OFFER_NO_GDOC: 'This record has no Google Drive link (GDoc) yet.',
  MAIL_NOT_CONFIGURED: 'The email service is not configured. Please contact the administrator.',
  MAIL_SEND_FAILED: 'Could not send the email. Please try again later.',
  STUDENT_SITE_URL_MISSING: 'The student site address is not configured. Please contact the administrator.',
}

// Lỗi từ server -> Error có câu thông báo ngắn cho giao diện
const toError = (e) => {
  const text = [e?.data?.statusMessage, e?.statusMessage].filter(Boolean).join(' | ')
  const code = Object.keys(MESSAGES).find((c) => text.includes(c))
  if (code) return new Error(MESSAGES[code])
  if (e?.data?.statusMessage?.startsWith('INVALID:')) return new Error(e.data.statusMessage.slice(8).trim())
  return new Error('Something went wrong. Please try again.')
}

const call = async (fn) => {
  try {
    return await fn()
  } catch (e) {
    throw toError(e)
  }
}

// { data: [{ id, mssv, i_status, FullName, DOB, Gender, PhoneNo, Email, IDNo, PRG }], count }
// statuses: mảng status cần lấy (rỗng = mọi status PREMBA)
export async function fetchPreOfferList({ search = '', page = 1, pageSize = 20, statuses = [] } = {}) {
  const query = { search, page, pageSize }
  if (statuses.length) query.statuses = statuses.join(',')
  const res = await call(() => $fetch('/api/pre-offer', { query }))
  return { data: res.data ?? [], count: res.count ?? 0 }
}

// Bản ghi cho form Edit -> { id, mssv, i_status, obj_json }
export async function fetchPreOffer(id) {
  return await call(() => $fetch('/api/pre-offer/detail', { query: { id } }))
}

export async function updatePreOffer(id, objJson) {
  await call(() => $fetch('/api/pre-offer/update', { method: 'POST', body: { id, objJson } }))
}

// action = 'accept' | 'on_board' | 'reject' -> status mới
export async function changePreOfferStatus(id, action) {
  const res = await call(() => $fetch('/api/pre-offer/status', { method: 'POST', body: { id, action } }))
  return res.i_status
}

// Link Drive lấy từ GDoc của bản ghi -> { folderUrl }
export async function getPreOfferDriveLink(id) {
  return await call(() => $fetch('/api/pre-offer/drive', { method: 'POST', body: { id } }))
}

// Gửi link đăng ký PRE-MBA tới một hoặc nhiều email (chuỗi ngăn cách bằng ;) ->
//   [{ email, status: 'sent' | 'already' | 'failed', sentAt, registered }]
// 'already': email đã được gửi link trước đó nên không gửi lại (registered = người đó đã nộp form).
export async function sendPreOfferInvite(emails) {
  const res = await call(() => $fetch('/api/pre-offer/invite', { method: 'POST', body: { email: emails } }))
  return res.results
}
