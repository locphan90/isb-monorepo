// Khai báo form môn học (chỉ khai báo, không có logic). Bảng: tbl_subject (xem sql/20261102_subject_form.sql)
// File này dùng cả ở trình duyệt lẫn server nên không import gì từ Vue/Nuxt.

export const SUBJECT_MENU_KEY = 'academic-subject' // khớp key trong config/menu.js
export const SUBJECT_BUTTONS = { SAVE: 'save', FEES: 'fees', DELETE: 'delete' }

// Danh sách "môn cần phải học" (System > Required Subjects): 1 dòng tbl_misc, cat = 'SUBJECTS', val = 'REQUIRED_LIST'
export const REQUIRED_SUBJECTS_MENU_KEY = 'system-subjects' // khớp key trong config/menu.js
export const REQUIRED_SUBJECTS_MAX = 300
export const REQUIRED_SUBJECT_TEXT_MAX = 200

export const SUBJECT_TYPES = ['Academic', 'Executive', 'PRE-MBA', 'Case']
export const SUBJECT_STAGES = [0, 1, 2, 3]

// Module của môn (không bắt buộc, trống = môn không thuộc module nào). Lưu ở obj_json.Module.
// Báo cáo Print MOET (Create Course) gộp điểm các môn CÙNG module theo hệ số của từng môn.
export const SUBJECT_MODULES = ['HRM', 'FIN', 'MIS']

// Gợi ý Program (prg) theo domain; vẫn nhập tay được (domain khác như ISP không có gợi ý)
export const PROGRAMS_BY_DOMAIN = {
  MBA: ['ALL', 'PSO', 'Talent'],
  EAP: ['ALL', 'PSO', 'Talent'],
  WSU: ['ALL', 'BBUS', 'BCOMM', 'BDATA'],
}

// Giới hạn dữ liệu (server kiểm tra lại)
export const SUBJECT_CODE_MAX = 30
export const SUBJECT_TEXT_MAX = 200
export const SUBJECT_MAX_FEE_PERIODS = 50
export const SUBJECT_MAX_AMOUNT = 1e12

// Học phí: Valid From / Valid Thru lưu dạng ngày 'YYYY-MM-DD' (dữ liệu cũ dạng quý: xem sql/20270104_subject_fee_dates.sql).
// Số quý mặc định của ô chọn quý (các form Rate, Create Course): từ quý hiện tại, đủ 2 năm.
export const FEE_QUARTER_OPTIONS_COUNT = 8

export const emptySubjectForm = () => ({
  subjCode: '',
  subjName: '',
  code: '',
  type: null,
  stage: null,
  module: '', // trống = không thuộc module nào
  prg: null, // null (không phải '') để nhãn ô Program nằm trong ô khi chưa chọn
})

// Một giai đoạn học phí: ValidFrom/ValidThru là ngày 'YYYY-MM-DD'; ValidThru '' = chưa có ngày kết thúc
export const emptyFeePeriod = () => ({ Fee: null, RetakeFee: null, ValidFrom: '', ValidThru: '' })
