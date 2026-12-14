// Khai báo hồ sơ giảng viên (chỉ khai báo, không có logic). Bảng: tbl_lecturer (xem sql/20261028_lecturer_table.sql)
// File này dùng cả ở trình duyệt lẫn server nên không import gì từ Vue/Nuxt.
//
// Cách chia dữ liệu:
//   - Trường hay truy vấn / lọc / sắp xếp / kiểm tra ràng buộc -> CỘT thật của bảng (LECTURER_COLUMN_FIELDS)
//   - Trường chỉ để xem / in / tính lương, ít khi lọc                -> gói trong cột obj_json (LECTURER_JSON_FIELDS)
// Muốn chuyển một trường giữa hai nhóm: sửa hai danh sách dưới đây + file SQL (cột) + hàm save_lecturer.

export const LECTURER_MENU_KEY = 'academic-lecturer-profile' // khớp key trong config/menu.js
export const LECTURER_STATUS = { ACTIVE: 1, RETIRED: 2, DELETED: 0 } // i_status: 1 đang dùng, 2 đã nghỉ (Retired), 0 đã xóa mềm (quy ước chung: core/data/schemas/recordStatus.js; 2 chỉ riêng giảng viên)
export const LECTURER_STATUS_LABEL = { 1: 'Active', 2: 'Retired' }

// Nút phân quyền (PermBtn) của menu Lecturer Profile
export const LECTURER_BUTTONS = {
  ADD_NEW: 'add_new', EDIT: 'edit', DELETE: 'delete', RETIRE: 'retire', // RETIRE cũng là quyền để kích hoạt lại (Activate)
  CHECK_LIST: 'check_list', PRINT_CONTRACT: 'print_contract', GOOGLE_DRIVE: 'google_drive' // Check list đọc Docs, Google Drive đọc GDoc, Print Contract tạm chưa làm
}

export const DEGREES = ['Doctor', 'Master', 'Phd candidate', 'PostGrad', 'Bachelor']
export const PIT_RATES = [0, 10, 15, 20, 25, 30, 3] // 0 = không khấu trừ thuế TNCN (dữ liệu cũ MBA_Lecturer có PIT = 0)
export const LECTURER_TYPES = ['Khoan viec', 'BTG-WSU MBA', 'BTG-Others', 'Co huu']
// Chưa có danh sách chính thức, chỉnh tại đây khi có
export const PAYMENT_TERMS = ['Monthly', 'Quarterly', 'Per course']
export const SOCIAL_INSURANCE = ['Yes', 'No']

// Tên trường trong form (PascalCase) -> tên cột trong tbl_lecturer
export const LECTURER_COLUMN_FIELDS = {
  FullName: 'full_name',
  Email: 'email',
  Type: 'type',
  HighestDegree: 'highest_degree',
  ContractStart: 'contract_start',
  ContractEnd: 'contract_end'
}

// Các trường nằm trong obj_json (server chỉ nhận đúng các khóa này, khóa lạ bị bỏ)
export const LECTURER_JSON_FIELDS = [
  'DOB', 'PhoneNo', 'IDNo', 'DOI', 'Nationality', 'Major',
  'TaxNo', 'PITRate', 'BankAccount', 'BankName',
  'ContractNo', 'PaymentTerm', 'SocialInsurance',
  // 3 trường dưới đây đến từ file import MBA_Lecturer (cột GDoc, Contracts, Docs); form chưa có ô nhập, chỉ giữ nguyên khi sửa
  'GDoc',      // link thư mục Google Drive hồ sơ giảng viên -> nút Google Drive ở lưới
  'Contracts', // mảng TẤT CẢ hợp đồng [{ ContractNo, ContractStart, ContractEnd, Type, PmtTerm, Insurance, Appendix... }] (các trường ContractNo/Start/End/Type... ở trên là hợp đồng mới nhất)
  'Docs'       // checklist hồ sơ { "Contract": true, "Resume": false, ... } -> nút Check list ở lưới
]

// Hai trường dạng cấu trúc (không phải chuỗi): server kiểm tra riêng bằng transformers/lecturerExtras.js
export const LECTURER_STRUCT_FIELDS = ['Contracts', 'Docs']
export const LECTURER_CONTRACTS_MAX = 50      // số hợp đồng tối đa trong Contracts
export const LECTURER_DOCS_MAX = 40           // số mục tối đa trong Docs
export const LECTURER_DOCS_KEY_MAX = 100      // độ dài tối đa tên một mục của Docs
export const LECTURER_JSON_MAX_CHARS = 50000  // kích thước tối đa (ký tự JSON) của Contracts

// Trường kiểu ngày ('YYYY-MM-DD')
export const LECTURER_DATE_FIELDS = ['DOB', 'DOI', 'ContractStart', 'ContractEnd']

// Giới hạn độ dài chuỗi (server kiểm tra lại)
export const LECTURER_TEXT_MAX = 200

export const emptyLecturerProfile = () => ({
  FullName: '',
  DOB: null,
  PhoneNo: '',
  IDNo: '',
  DOI: null,
  Email: '',
  Nationality: '',
  HighestDegree: null,
  Major: '',
  TaxNo: '',
  PITRate: null,
  BankAccount: '',
  BankName: '',
  ContractNo: '',
  ContractStart: null,
  ContractEnd: null,
  Type: null,
  PaymentTerm: null,
  SocialInsurance: null,
  GDoc: '',
  Contracts: null,
  Docs: null
})

// Import giảng viên từ file xuất của bảng MBA_Lecturer (Test Page > Import Lecturer)
export const LECTURER_IMPORT_MAX_ROWS = 500
export const LECTURER_IMPORT_MAX_BYTES = 5 * 1024 * 1024
