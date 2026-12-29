// Khai báo cấu trúc bảng tbl_course (chỉ khai báo, không có logic)
// Cột: id, course_name, subject, coef, rate, obj_rate, pic, start_date, end_date, obj_lecturer, i_status, created_by, created_at, updated_at
// obj_rate = các Rate chọn lúc tạo khóa (xem sql/20261120_multi_rate.sql); rate = Rate chọn đầu tiên (cột cũ)
// File này server cũng import (qua courseRules.js) nên không import gì từ Vue/Nuxt.

export const COURSE_TABLE = 'tbl_course'
export const COURSE_STATUS = { ACTIVE: 1, DELETED: 0 } // xóa luôn là soft delete (i_status = 0); quy ước chung: core/data/schemas/recordStatus.js
// Menu Create Course của domain EAP (trang EAP-Create-Course): có node phân quyền và nút RIÊNG, tách khỏi COURSE_MENU_KEY của trang MBA.
// Nút ở trang EAP: <PermBtn :menu-key="COURSE_EAP_MENU_KEY" btn-key="...">; API của trang EAP: requireAdminAccess(event, COURSE_EAP_MENU_KEY, btn)
export const COURSE_EAP_MENU_KEY = 'academic-course-create-eap'
export const COURSE_MENU_KEY = 'academic-course-create' // khớp key trong config/menu.js

export const COURSE_BUTTONS = { EDIT: 'edit', STUDENTS: 'students', GRADES: 'grades', EXAM_LIST: 'exam_list', MARK_SHEET: 'mark_sheet', IMPORT_GRADES: 'import_grades', PRINT_MOET: 'print_moet', ADD_COST: 'add_cost', DELETE: 'delete', LOCK_GRADES: 'lock_grades', PROGRESS: 'progress' } // nút phân quyền (PermBtn) của menu Create Course

// Import điểm từ file MarkSheet đã nhập tay (nút Import grades): giới hạn file và các cột điểm
export const GRADE_IMPORT_MAX_BYTES = 2 * 1024 * 1024 // 2 MB
export const GRADE_IMPORT_MAX_ROWS = 2000              // số dòng sinh viên tối đa trong một file
export const GRADE_IMPORT_SCORE_KEYS = ['A1', 'A2', 'A3', 'A4']
export const GRADE_IMPORT_GRADE_MAX = 20               // độ dài tối đa của ô Grade

export const COURSE_LECTURER_ROLES = ['Lecturer', 'Teaching assistant', 'Co-teach', 'Case Challenge', 'Guest Speaker']

// Individual Payment của từng giảng viên trong khóa: 'Yes' | 'No' (lưu dạng chuỗi trong obj_lecturer; dòng cũ không có thì coi là 'No')
export const COURSE_INDIVIDUAL_PAYMENT = ['Yes', 'No']
export const normalizeIndividualPayment = (v) => (v === 'Yes' ? 'Yes' : 'No')

// Chi phí khác trả cho giảng viên (ngoài lương dạy): loại, đơn vị tính, đơn giá và số lượng
export const COURSE_COST_TYPES = ['Per Diem', 'Air Ticket', 'Other']
export const COURSE_COST_UNITS = ['Ticket(s)', 'Day(s)']
// Gợi ý đơn vị theo loại chi phí khi người dùng đổi loại (Other: giữ nguyên đơn vị đang chọn)
export const COURSE_COST_UNIT_BY_TYPE = { 'Per Diem': 'Day(s)', 'Air Ticket': 'Ticket(s)' }
export const COURSE_MAX_OTHER_COSTS = 20 // số dòng chi phí khác tối đa cho một giảng viên

export const emptyOtherCost = () => ({
  type: 'Per Diem',
  unit: 'Day(s)',
  unit_price: 0,
  qty: 1
})

// defaults: giá trị mặc định cho dòng mới { cost_up, start_date, end_date } (Rate đã chọn, ngày đầu / cuối của khóa)
export const emptyCourseLecturer = (defaults = {}) => ({
  lecturer: null,  // giảng viên chọn từ danh sách: { email, name }
  role: 'Lecturer',
  cost_up: defaults.cost_up ?? 0, // lương theo giờ (mặc định = Rate đã chọn của khóa)
  cost_qty: 0,     // số giờ dạy
  noofsection: 0,  // số buổi dạy
  individual_payment: 'No', // Individual Payment: 'Yes' | 'No'
  start_date: defaults.start_date ?? '', // ngày bắt đầu dạy 'YYYY-MM-DD' (mặc định = ngày đầu của khóa)
  end_date: defaults.end_date ?? '',     // ngày kết thúc dạy (mặc định = ngày cuối của khóa)
  other_costs: []  // [{ type, unit, unit_price, qty }]
})

// quarter: quý dạng 'YYYYQn' (vd '2026Q4'); khóa kéo dài cả quý nên không còn nhập ngày bắt đầu/kết thúc
// subject_key: khóa của dòng môn đã chọn ('<prg>|<mã môn>'): cùng mã môn có thể có ở nhiều dòng
// program: chỉ dùng khi môn học KHÔNG có program hợp lệ (môn cũ lưu tên domain trong cột prg): chọn program của lớp lúc tạo khóa
// class_name: chỉ dùng cho domain nhập tay tên lớp (vd WSU)
// pic: email người phụ trách (PIC) chọn từ tbl_misc (cat = 'PIC', val = domain); '' = chưa chọn. Lưu ở cột tbl_course.pic
// rate_ids: id các Rate được chọn (nhiều Rate); danh sách Rate hợp lệ tra theo loại môn + quý, server kiểm tra lại
export const emptyCourseForm = () => ({
  subject_key: '',
  quarter: '',
  program: '',
  class_name: '',
  pic: '',
  coef: 1,
  rate_ids: [],
  lecturers: [emptyCourseLecturer()]
})

// Hệ số mặc định của khóa theo MÃ MÔN (subj_code, không phân biệt hoa thường); môn không có trong bảng thì hệ số 1.
// Chỉ là giá trị điền sẵn lúc chọn môn ở form tạo khóa, người dùng vẫn sửa được. Đổi / thêm môn: sửa bảng này.
export const COURSE_COEF_BY_SUBJECT = {
  LDS: 0.4, WM: 0.4, DA: 0.4,
  LSI: 0.6, IDM: 0.6, MIS: 0.6,
}
export const COURSE_DEFAULT_COEF = 1

// Báo cáo Print MOET: chỉ tính sinh viên có objProfile.MOET = giá trị này
export const MOET_PROGRAM_VALUE = 'MBA'
