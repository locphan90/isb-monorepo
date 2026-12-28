// Quy ước status của tbl_student (cột status, dạng <số>-<TÊN>). Chỉ khai báo + hàm thuần nhỏ; dùng ở cả trình duyệt lẫn server.
// SQL tương ứng: sql/20261225_student_status_text.sql. DB tự tách 2 cột: s_status (số) và v_status (phần sau số).
//
// SỐ là NHÓM, dùng để lọc / phân quyền (không đổi). TÊN là trạng thái cụ thể: thêm tên mới (vd '2-DEFER_FINANCE',
// '4-GRAD_GOOD') thì không phải sửa code; chỉ cần chữ HOA, số và "_".

export const STATUS_GROUP = { DELETED: 0, CURRENT: 1, DEFER: 2, DROP: 3, GRAD: 4, APPLICATION: 5, PREMBA: 6 }

// Các status của sinh viên
export const STUDENT_STATUS = {
  DELETED: '0-DELETED',
  CURRENT: '1-CURRENT',
  ENROLL: '1-ENROLL',
  ONSHORE: '1-ONSHORE',
  ONBOARD: '1-ONBOARD',
  GRADUATING: '1-GRADUATING',
  DEFER: '2-DEFER',
  DROP: '3-DROP',
  GRAD: '4-GRAD',
}

// Các status của application. KHÔNG đổi giá trị (đã ghi vào DB).
export const APPLICATION_STATUS = { PROSPECT: '5-PROSPECT', OFFERED: '5-OFFERED', ACCEPTED: '5-ACCEPTED', REJECTED: '5-REJECTED' }

// Các status của bản ghi PREMBA (Pre-Offer Manager). KHÔNG đổi giá trị (đã ghi vào DB).
export const PREMBA_STATUS = { PROSPECT: '6-PROSPECT', ACCEPTED: '6-ACCEPTED', ON_BOARD: '6-ON_BOARD', REJECTED: '6-REJECTED' }

// Tên hiển thị riêng; status không khai ở đây hiện theo phần TÊN (xem statusLabel)
export const STATUS_LABELS = {
  '1-CURRENT': 'Current',
  '1-ENROLL': 'Enroll',
  '1-ONSHORE': 'Onshore',
  '1-ONBOARD': 'Onboard',
  '1-GRADUATING': 'Graduating',
  '2-DEFER': 'Deferred',
  '3-DROP': 'Dropped',
  '2-DEFER_INTAKE_DELAY': 'Intake delay',
  '3-DROP_WITHDRAWAL': 'Withdrawal',
  '3-DROP_EXPELLED': 'Expelled',
  '3-DROP_INITIAL': 'Initial drop',
  '3-DROP_INACTIVE': 'Inactive',
  '4-GRAD': 'Graduated',
}

// Số nhóm của một status ('2-DEFER' -> 2); giá trị sai -> NaN
export const statusGroup = (s) => {
  const m = /^(\d{1,2})-[A-Z0-9_]+$/.exec(String(s ?? ''))
  return m ? Number(m[1]) : NaN
}

// Các nhóm "sinh viên thật" (không gồm application / PREMBA)
export const STUDENT_GROUPS = [STATUS_GROUP.CURRENT, STATUS_GROUP.DEFER, STATUS_GROUP.DROP, STATUS_GROUP.GRAD]

export const isCurrentStudentStatus = (s) => statusGroup(s) === STATUS_GROUP.CURRENT
export const isApplicationStatus = (s) => statusGroup(s) === STATUS_GROUP.APPLICATION
export const isPrembaStatus = (s) => statusGroup(s) === STATUS_GROUP.PREMBA

// Tên để hiện: có trong STATUS_LABELS -> tên đó; không thì đổi phần TÊN ('ON_BOARD' -> 'On Board')
export const statusLabel = (s) => {
  if (STATUS_LABELS[s]) return STATUS_LABELS[s]
  if (Number.isNaN(statusGroup(s))) return ''
  return String(s).replace(/^\d+-/, '').split('_').filter(Boolean).map((w) => w[0] + w.slice(1).toLowerCase()).join(' ')
}

// Ô filter Status ở danh sách Admission: bốn status của application (thứ tự dùng)
export const APPLICATION_STATUS_FILTER_OPTIONS = [
  APPLICATION_STATUS.PROSPECT, APPLICATION_STATUS.OFFERED, APPLICATION_STATUS.ACCEPTED, APPLICATION_STATUS.REJECTED,
].map((value) => ({ value, title: statusLabel(value) }))

// Ô filter Status ở Pre-Offer Manager: 3 status (Rejected có trong dữ liệu nhưng không có trong bộ lọc, chỉ thấy ở "All statuses")
export const PREMBA_STATUS_FILTER_OPTIONS = [
  PREMBA_STATUS.PROSPECT, PREMBA_STATUS.ACCEPTED, PREMBA_STATUS.ON_BOARD,
].map((value) => ({ value, title: statusLabel(value) }))

// Phạm vi NHÓM status mà danh sách của từng menu được phép thấy (server cắt theo đây, trình duyệt không vượt được).
// Menu không khai -> `default`: sinh viên thật (nhóm 1-4), KHÔNG có application / PREMBA.
export const menuStatusScope = {
  default: STUDENT_GROUPS,
  admission: [...STUDENT_GROUPS, STATUS_GROUP.APPLICATION, STATUS_GROUP.PREMBA],
}
export const getMenuStatusScope = (menuKey) => menuStatusScope[menuKey] ?? menuStatusScope.default

// Chuyển status của application (server kiểm tra: chỉ đổi khi status hiện tại thuộc `from`).
//   reject          : Prospect / Offered / Accepted -> Rejected
//   back_to_prospect: Offered / Accepted / Rejected -> Prospect
//   offered         : Prospect -> Offered (xảy ra khi in Offer, xem OFFER_SETS_STATUS)
export const APPLICATION_TRANSITIONS = {
  reject: { from: [APPLICATION_STATUS.PROSPECT, APPLICATION_STATUS.OFFERED, APPLICATION_STATUS.ACCEPTED], to: APPLICATION_STATUS.REJECTED },
  back_to_prospect: { from: [APPLICATION_STATUS.OFFERED, APPLICATION_STATUS.ACCEPTED, APPLICATION_STATUS.REJECTED], to: APPLICATION_STATUS.PROSPECT },
  offered: { from: [APPLICATION_STATUS.PROSPECT], to: APPLICATION_STATUS.OFFERED },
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
export const canTransition = (action, status) => APPLICATION_TRANSITIONS[action]?.from.includes(status) === true
