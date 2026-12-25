// Khai báo Pre-Offer Manager (Admission > Pre-Offer Manager): danh sách bản ghi PREMBA (tbl_student, nhóm 6-).
// Chỉ khai báo, không có logic — hàm xử lý ở data/transformers/preOffer.js. Dùng cả ở trình duyệt lẫn server nên không import Vue / Nuxt.
//
// Dữ liệu: PreID = MSSV của tbl_student (lấy từ lúc import). Thông tin còn lại nằm trong obj_json theo nhóm / trường của
// studentProfileSchema (packages/core/data/schemas/studentProfileSchema.js).
// Status: 6-PROSPECT, 6-ACCEPTED, 6-ON_BOARD, 6-REJECTED (data/schemas/studentStatus.js: PREMBA_STATUS).

import { PREMBA_STATUS, statusGroup, STATUS_GROUP } from './studentStatus.js'

// Khớp key trong config/menu.js. ĐỔI key = mất quyền menu / nút đã cấp.
export const PRE_OFFER_MENU_KEY = 'admission-pre-offer'

// Quyền nút = key action bên dưới (btn-key của PermBtn). ĐỔI key = mất quyền nút đã cấp.
export const PRE_OFFER_BUTTONS = {
  DRIVE: 'pre_offer_drive',
  EDIT: 'pre_offer_edit',
  REJECT: 'pre_offer_reject',
  ACCEPT: 'pre_offer_accept',
  ON_BOARD: 'pre_offer_on_board',
  // Nút ở đầu trang (không phải action của dòng): gửi link đăng ký PRE-MBA cho một email
  SEND_LINK: 'pre_offer_send_link',
}

// Action trên từng dòng, theo thứ tự icon hiện ra.
//   run     : tên hàm xử lý (composables/usePreOfferActions.js; 'edit' do trang mở form Edit)
//   statuses / groups: action chỉ hiện với bản ghi có status (giá trị / số nhóm) thuộc danh sách này
//   status  : tên chuyển status trong PREMBA_TRANSITIONS (studentStatus.js), nếu action đổi status
export const preOfferActions = [
  { key: PRE_OFFER_BUTTONS.DRIVE, label: 'Google Drive', icon: 'mdiGoogleDrive', run: 'drive', groups: [STATUS_GROUP.PREMBA] },
  { key: PRE_OFFER_BUTTONS.EDIT, label: 'Edit', icon: 'mdiPencilBoxOutline', run: 'edit', groups: [STATUS_GROUP.PREMBA] },
  { key: PRE_OFFER_BUTTONS.REJECT, label: 'Reject', icon: 'mdiAccountCancelOutline', run: 'reject', transition: 'reject', statuses: [PREMBA_STATUS.PROSPECT, PREMBA_STATUS.ACCEPTED] },
  { key: PRE_OFFER_BUTTONS.ACCEPT, label: 'Accept', icon: 'mdiCheckCircleOutline', run: 'accept', transition: 'accept', statuses: [PREMBA_STATUS.PROSPECT] },
  { key: PRE_OFFER_BUTTONS.ON_BOARD, label: 'On Board', icon: 'mdiAccountArrowRightOutline', run: 'onBoard', transition: 'on_board', statuses: [PREMBA_STATUS.ACCEPTED] },
]

export const getPreOfferAction = (key) => preOfferActions.find((a) => a.key === key) ?? null

// Nút hợp lệ của menu: action của dòng + nút ở đầu trang (server từ chối key lạ)
export const isPreOfferButton = (key) => !!getPreOfferAction(key) || key === PRE_OFFER_BUTTONS.SEND_LINK

// Link đăng ký PRE-MBA gửi cho người đăng ký: <site sinh viên>/premba-register (đăng nhập Google bằng đúng email nhận link).
// Đường dẫn KHỚP apps/student/config/menu.js và packages/core/data/schemas/prembaApplicant.js (PREMBA_REGISTER_PATH).
export const PREMBA_REGISTER_PATH = '/premba-register'
export const PRE_OFFER_INVITE_EMAIL_MAX = 200
// Số email tối đa mỗi lần bấm Send (nhập nhiều email, ngăn cách bằng ;)
export const PRE_OFFER_INVITE_BATCH_MAX = 20
const matchesStatus = (a, status) =>
  !!a && (a.statuses ? a.statuses.includes(status) : a.groups.includes(statusGroup(status)))
// Action hiện ra với bản ghi ở status này (giao diện ẩn nút, server kiểm tra lại)
export const getPreOfferActionsFor = (status) => preOfferActions.filter((a) => matchesStatus(a, status))

export const preOfferActionAllowedForStatus = (key, status) => matchesStatus(getPreOfferAction(key), status)

// Các cột của danh sách (Status hiện sau ID No / PRG theo thứ tự yêu cầu: PreID ... PRG, rồi Status, rồi Action)
export const PRE_OFFER_COLUMNS = [
  { key: 'mssv', label: 'PreID' },
  { key: 'FullName', label: 'Full Name' },
  { key: 'DOB', label: 'DOB' },
  { key: 'Gender', label: 'Gender' },
  { key: 'PhoneNo', label: 'Phone No' },
  { key: 'Email', label: 'Email' },
  { key: 'IDNo', label: 'ID No' },
  { key: 'PRG', label: 'PRG' },
]

// ── Form Edit PRE-MBA Application ──
// Trường objProfile được sửa (jsonKey trong studentProfileSchema). Server chỉ nhận đúng các khóa này.
export const PRE_OFFER_PROFILE_KEYS = [
  'FullName', 'DOB', 'Gender', 'PhoneNo', 'Personalmail', 'EntryDate', 'GradFrom', 'Major', 'IDNo', 'RegAddress', 'AdhocDiscount',
]
// Nhóm schema server được ghi (key trong studentProfileSchema)
export const PRE_OFFER_GROUP_KEYS = ['objProfile', 'preMba']
// Nhóm checkbox: PreMBA (key nhóm schema 'preMba', groupJsonPath 'PreMBA'), 2 cột như hình mẫu
export const PRE_OFFER_CHECK_COLUMNS = [
  ['PoE', 'PoF', 'PoM', 'PoMA'],
  ['PoSM', 'PoAM', 'PoSB'],
]
export const PRE_OFFER_CHECK_KEYS = PRE_OFFER_CHECK_COLUMNS.flat()

// Giới hạn độ dài ô nhập tên (khớp form Add Application)
export const PRE_OFFER_NAME_MAX = 240
