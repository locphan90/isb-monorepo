// data/schemas/studentActions.js
//
// Action (icon) trên cột Action của danh sách sinh viên và toolbar trang chi tiết.
// Gồm 2 phần, tách riêng để thêm / bớt cho từng menu rất dễ:
//
//   1) studentActionDefs  : DANH MỤC mọi action (key, tên, icon, modal sẽ mở). Khai 1 lần.
//   2) menuStudentActions : mỗi MENU dùng những action nào, theo thứ tự icon hiện ra.
//
// ── Thêm 1 icon / action mới cho một menu ──────────────────────────────────────────
//   a. Action CHƯA có: thêm 1 dòng vào studentActionDefs (icon là tên trong @mdi/js, vd 'mdiEmailFastOutline').
//   b. Thêm key của nó vào mảng của menu cần dùng trong menuStudentActions.
//   c. Nếu `modal` là loại mới: thêm 1 nhánh `v-else-if` trong components/StudentProfile/StudentActionModal.vue
//      và 1 dòng tiêu đề trong TITLES của file đó.
//   Xong. Nút tự xuất hiện trong cây phân quyền (System > User Manager / Access Menu) sau khi mở trang một lần
//   (cơ chế PermBtn), rồi cấp quyền nút cho user như các nút khác.
//
// ── Lưu ý ──────────────────────────────────────────────────────────────────────────
//   - `key` của action chính là `btn-key` trong phân quyền: ĐỔI key = mất quyền nút đã cấp. Đừng đổi key cũ.
//   - Menu không có tên ở menuStudentActions thì không hiện icon nào.
//   - Server cũng kiểm tra bảng này: action không thuộc menu thì bị từ chối kể cả khi user có quyền nút.
//   - Chỉ khai menu có `studentList: true` trong config/menu.js.
//   - `statuses` (tùy chọn): action chỉ hiện với sinh viên có status thuộc danh sách này (xem studentStatus.js). `groups`: lọc theo số nhóm. Không khai cả hai = mọi status.
//   - `run` (tùy chọn): action chạy thẳng (không mở modal) — tên hàm xử lý nằm ở composables/useApplicationActions.js.

import { statusGroup, STATUS_GROUP, STUDENT_GROUPS, APPLICATION_STATUS } from './studentStatus.js'

const APPLICATION = [STATUS_GROUP.APPLICATION]

export const studentActionDefs = {
  edit_student: {
    label: 'Edit Student',
    icon: 'mdiPencilOutline',
    modal: 'edit', // khớp với nhánh trong components/StudentProfile/StudentActionModal.vue
  },
  view_grades: {
    label: 'View Grades',
    icon: 'mdiSchoolOutline',
    modal: 'grades',
  },
  print_documents: {
    label: 'Print',
    icon: 'mdiPrinterOutline',
    modal: 'print', // hộp thoại PrintDocumentsModal.vue (các mẫu khai ở advisorPrintSchema.js)
  },
  change_status: {
    label: 'Change Status',
    icon: 'mdiAccountSwitchOutline',
    modal: 'changeStatus', // ChangeStatusModal.vue (status theo domain khai ở studentStatusChange.js)
    groups: STUDENT_GROUPS, // nhóm không được đổi status vẫn mở được để xem lịch sử (canChangeStatus)
  },
  update_english: {
    label: 'Update English Test',
    icon: 'mdiTranslate',
    modal: 'englishTest', // EnglishTestModal.vue
    groups: STUDENT_GROUPS,
  },
  view_payment: {
    label: 'View Payment Status',
    icon: 'mdiCashCheck',
    modal: 'payment',
  },
  send_schedule: {
    label: 'Send Schedule',
    icon: 'mdiEmailFastOutline',
    modal: 'sendSchedule',
    groups: STUDENT_GROUPS, // chỉ cho sinh viên thật, không cho hồ sơ application
  },

  // ── Action của hồ sơ application (menu Admission, chỉ hiện với nhóm 5) ──
  application_drive: {
    label: 'Google Drive',
    icon: 'mdiGoogleDrive',
    run: 'drive', // mở thẳng folder Drive của application (tạo nếu chưa có)
    groups: APPLICATION,
  },
  print_feedback: {
    label: 'Print Application Feedback',
    icon: 'mdiFileDocumentOutline',
    run: 'feedback', // tải file Excel theo mẫu Feedback_Application.xlsx
    groups: APPLICATION,
  },
  edit_application: {
    label: 'Edit Application',
    icon: 'mdiPencilBoxOutline',
    modal: 'editApplication',
    groups: APPLICATION,
  },
  print_offer: {
    label: 'Print Offer',
    icon: 'mdiFileSign',
    run: 'offer', // tải file Excel theo mẫu Offer_ApplicationID_TenSV.xlsx
    statuses: [APPLICATION_STATUS.PROSPECT, APPLICATION_STATUS.OFFERED, APPLICATION_STATUS.ACCEPTED],
  },
  convert_to_student: {
    label: 'Convert to Student',
    icon: 'mdiAccountSchoolOutline',
    modal: 'convertToStudent', // hỏi MSSV + Class, rồi: MSSV mới, Class, ApplicationID cũ lưu vào obj_json, status -> 1-CURRENT
    statuses: [APPLICATION_STATUS.OFFERED],
  },
  back_to_prospect: {
    label: 'Back to Prospect',
    icon: 'mdiUndoVariant',
    run: 'backToProspect',
    statuses: [APPLICATION_STATUS.OFFERED, APPLICATION_STATUS.ACCEPTED, APPLICATION_STATUS.REJECTED],
  },
  reject_application: {
    label: 'Reject',
    icon: 'mdiAccountCancelOutline',
    run: 'reject',
    statuses: [APPLICATION_STATUS.PROSPECT, APPLICATION_STATUS.OFFERED, APPLICATION_STATUS.ACCEPTED],
  },
}

// Key menu (config/menu.js) -> danh sách key action, đúng thứ tự icon hiện ra.
export const menuStudentActions = {
  'registrar-student-list': ['edit_student', 'view_grades'],
  'accounting-student-list': ['view_payment'],
  // Admission: nhóm action của application đứng trước, send_schedule giữ lại cho sinh viên thật (mỗi action tự ẩn theo `statuses`)
  'admission': [
    'application_drive', 'print_feedback', 'edit_application', 'print_offer', 'convert_to_student', 'back_to_prospect', 'reject_application',
    'send_schedule'
  ],
  // Student Advisor: xem điểm (chỉ xem) + in mẫu
  'student-advisor': ['view_grades', 'print_documents', 'change_status', 'update_english'],
}

// Action của một menu, dạng [{ key, label, icon, modal }] (key chưa khai trong defs thì bỏ qua).
export function getMenuStudentActions(menuKey) {
  const keys = menuStudentActions[menuKey] ?? []
  return keys.filter((k) => studentActionDefs[k]).map((k) => ({ key: k, ...studentActionDefs[k] }))
}

// Menu này có dùng action này không (server dùng để chặn action không thuộc menu).
export function menuHasStudentAction(menuKey, actionKey) {
  return (menuStudentActions[menuKey] ?? []).includes(actionKey)
}

// Action có hiện với sinh viên ở status này không (action không khai `statuses` = hiện với mọi status).
export function isActionAvailableForStatus(action, status) {
  if (action?.groups && !action.groups.includes(statusGroup(status))) return false
  if (action?.statuses && !action.statuses.includes(status)) return false
  return true
}

// Action của menu, đã lọc theo status của sinh viên: dùng ở danh sách và trang chi tiết.
export function getStudentActionsFor(menuKey, status) {
  return getMenuStudentActions(menuKey).filter((a) => isActionAvailableForStatus(a, status))
}

// Server: action của application có hợp lệ với status hiện tại của bản ghi không.
export function actionAllowedForStatus(actionKey, status) {
  const def = studentActionDefs[actionKey]
  return !!def && isActionAvailableForStatus(def, status)
}
