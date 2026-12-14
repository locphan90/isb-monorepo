// Quy ước status của tbl_student (cột i_status). Chỉ khai báo + hàm thuần nhỏ; dùng ở cả trình duyệt lẫn server.
// SQL tương ứng: sql/20261203_student_status.sql (đổi con số ở đây thì phải đổi ở đó).
//
//   0        = đã hủy / xóa mềm (như mọi bảng, xem packages/core/data/schemas/recordStatus.js)
//   1 - 9    = sinh viên hiện tại
//   10 - 19  = sinh viên đã rời (tốt nghiệp, bỏ học, đi Úc, ...)
//   20 - 29  = hồ sơ application: Prospect, Offered, Accepted, Rejected (dùng lần lượt từ 20; 24-29 dự phòng)
//   30 - 39  = bản ghi PREMBA (lấy từ lúc import dữ liệu vào bảng sinh viên): 30 Prospect, 31 Accepted, 32 On Board, 33 Rejected
//              (dùng lần lượt từ 30; 34-39 dự phòng). Quản lý ở Admission > Pre-Offer Manager.

export const STUDENT_STATUS_RANGES = {
  current: [1, 9],
  former: [10, 19],
  application: [20, 29],
  premba: [30, 39],
}

// Các status của application. KHÔNG đổi số (đã ghi vào DB).
export const APPLICATION_STATUS = { PROSPECT: 20, OFFERED: 21, ACCEPTED: 22, REJECTED: 23 }

// Các status của bản ghi PREMBA (Pre-Offer Manager). KHÔNG đổi số (đã ghi vào DB).
export const PREMBA_STATUS = { PROSPECT: 30, ACCEPTED: 31, ON_BOARD: 32, REJECTED: 33 }

// Tên hiển thị của từng status đã đặt tên. Status chưa đặt tên hiện theo nhóm (xem statusLabel).
export const STATUS_LABELS = {
  [APPLICATION_STATUS.PROSPECT]: 'Prospect',
  [APPLICATION_STATUS.OFFERED]: 'Offered',
  [APPLICATION_STATUS.ACCEPTED]: 'Accepted',
  [APPLICATION_STATUS.REJECTED]: 'Rejected',
  [PREMBA_STATUS.PROSPECT]: 'Prospect',
  [PREMBA_STATUS.ACCEPTED]: 'Accepted',
  [PREMBA_STATUS.ON_BOARD]: 'On Board',
  [PREMBA_STATUS.REJECTED]: 'Rejected',
}

const inRange = (s, [from, to]) => Number.isInteger(s) && s >= from && s <= to

export const isCurrentStudentStatus = (s) => inRange(s, STUDENT_STATUS_RANGES.current)
export const isFormerStudentStatus = (s) => inRange(s, STUDENT_STATUS_RANGES.former)
export const isApplicationStatus = (s) => inRange(s, STUDENT_STATUS_RANGES.application)
export const isPrembaStatus = (s) => inRange(s, STUDENT_STATUS_RANGES.premba)

// Tên để hiện: status đã đặt tên -> tên đó; chưa đặt tên -> tên nhóm (kèm số nếu có nhiều status trong nhóm)
export const statusLabel = (s) => {
  const n = Number(s)
  if (STATUS_LABELS[n]) return STATUS_LABELS[n]
  if (isCurrentStudentStatus(n)) return 'Student'
  if (isFormerStudentStatus(n)) return `Former student (${n})`
  if (isApplicationStatus(n)) return `Application (${n})`
  if (isPrembaStatus(n)) return `PreMBA (${n})`
  return n === 0 ? 'Cancelled' : ''
}

// Mọi số trong khoảng [from, to]
export const statusSpan = ([from, to]) => Array.from({ length: to - from + 1 }, (_, i) => from + i)

// Ô filter Status ở danh sách Admission: bốn status của application (thứ tự dùng)
export const APPLICATION_STATUS_FILTER_OPTIONS = [
  APPLICATION_STATUS.PROSPECT, APPLICATION_STATUS.OFFERED, APPLICATION_STATUS.ACCEPTED, APPLICATION_STATUS.REJECTED,
].map((value) => ({ value, title: STATUS_LABELS[value] }))

// Ô filter Status ở Pre-Offer Manager: 3 status (Rejected có trong dữ liệu nhưng không có trong bộ lọc, chỉ thấy ở "All statuses")
export const PREMBA_STATUS_FILTER_OPTIONS = [
  PREMBA_STATUS.PROSPECT, PREMBA_STATUS.ACCEPTED, PREMBA_STATUS.ON_BOARD,
].map((value) => ({ value, title: STATUS_LABELS[value] }))

// Phạm vi status mà danh sách của từng menu được phép thấy (server cắt theo đây, trình duyệt không vượt được).
// Menu không khai -> `default`: sinh viên hiện tại + đã rời, KHÔNG có application / PREMBA.
export const menuStatusScope = {
  default: [1, 19],
  admission: [1, 39],
}
export const getMenuStatusScope = (menuKey) => menuStatusScope[menuKey] ?? menuStatusScope.default

// Chuyển status của application (server kiểm tra: chỉ đổi khi status hiện tại thuộc `from`).
//   reject          : Prospect / Offered / Accepted -> Rejected
//   back_to_prospect: Offered / Accepted / Rejected -> Prospect
//   offered         : Prospect -> Offered (xảy ra khi in Offer, xem OFFER_SETS_STATUS)
export const APPLICATION_TRANSITIONS = {
  reject: { from: [20, 21, 22], to: APPLICATION_STATUS.REJECTED },
  back_to_prospect: { from: [21, 22, 23], to: APPLICATION_STATUS.PROSPECT },
  offered: { from: [20], to: APPLICATION_STATUS.OFFERED },
}

// Chuyển status của bản ghi PREMBA (server kiểm tra: chỉ đổi khi status hiện tại thuộc `from`).
//   accept  : Prospect -> Accepted
//   on_board: Accepted -> On Board
//   reject  : Prospect / Accepted -> Rejected
export const PREMBA_TRANSITIONS = {
  accept: { from: [PREMBA_STATUS.PROSPECT], to: PREMBA_STATUS.ACCEPTED },
  on_board: { from: [PREMBA_STATUS.ACCEPTED], to: PREMBA_STATUS.ON_BOARD },
  reject: { from: [PREMBA_STATUS.PROSPECT, PREMBA_STATUS.ACCEPTED], to: PREMBA_STATUS.REJECTED },
}

// In Offer có tự chuyển Prospect -> Offered không. Đặt false nếu muốn đổi status bằng tay.
export const OFFER_SETS_STATUS = true

// Có thể đổi status theo `action` từ status hiện tại không (giao diện ẩn nút, server kiểm tra lại)
export const canTransition = (action, status) => APPLICATION_TRANSITIONS[action]?.from.includes(Number(status)) === true
