// Khai báo form Add Application (menu Admission). Chỉ khai báo, không có logic — hàm xử lý ở
// data/transformers/applicationForm.js. Dùng cả ở trình duyệt lẫn server nên không import Vue/Nuxt.
//
// Form này THAY form nhập sinh viên (Registrar > Add Student, tạm thời không dùng): dữ liệu ghi vào tbl_student,
// ApplicationID = MSSV, các thông tin còn lại vào obj_json theo đúng nhóm/trường của studentProfileSchema
// (packages/core/data/schemas/studentProfileSchema.js).

// Quyền: nút "Add Application" nằm ở menu Admission (PermBtn tự đăng ký vào cây phân quyền).
// ĐỔI key = mất quyền nút đã cấp.
export const APPLICATION_MENU_KEY = 'admission' // khớp key trong config/menu.js
export const APPLICATION_ADD_BUTTON = 'add_application'
// Quyền nút của các action trên hồ sơ application. Trùng key action trong data/schemas/studentActions.js
// (btn-key của PermBtn = key action; ĐỔI key = mất quyền đã cấp).
export const APPLICATION_BUTTONS = {
  DRIVE: 'application_drive',
  FEEDBACK: 'print_feedback',
  EDIT: 'edit_application',
  OFFER: 'print_offer',
  CONVERT: 'convert_to_student',
  BACK_TO_PROSPECT: 'back_to_prospect',
  REJECT: 'reject_application',
}

// Các nhóm dữ liệu (key trong studentProfileSchema) mà form Add / Edit Application được ghi; server không cho ghi nhóm khác.
export const APPLICATION_GROUP_KEYS = ['objProfile', 'objEng', 'preMba', 'exemption', 'scholarship']

// Giá trị mặc định khi mở form (theo hình mẫu); đổi ở đây khi học phí / số tiền chấp nhận thay đổi
export const APPLICATION_DEFAULTS = {
  tuitionFee: 396000000,
  amountToAccept: 10000000,
  adhocDiscount: 0,
}

// Số quý hiển thị ở ô Entry Q: từ 2 quý trước quý hiện tại, tổng cộng 8 quý
export const ENTRY_QUARTER_BACK = 2
export const ENTRY_QUARTER_COUNT = 8

export const GENDER_OPTIONS = ['Male', 'Female']

// FOP (objProfile.FOP): tạm thời chỉ có 2 giá trị để chọn; thêm / đổi giá trị ở đây (server dùng chính danh sách này để kiểm tra)
export const FOP_OPTIONS = ['ISB', '<>ISB']

// Số mục Exemption tối đa được tick: nút "Update" chỉ cho 2 mục, nút "Update wz ISB Exemption" cho 4 mục (hai nút còn lại giống hệt nhau).
// Server chỉ chặn ở mức tối đa (isb), vì chỉ biết dữ liệu chứ không biết nút nào được bấm.
export const EXEMPTION_LIMITS = { standard: 2, isb: 4 }

// Loại chứng chỉ tiếng Anh (objEng.EnglishTest)
export const ENGLISH_TEST_OPTIONS = ['IELTS', 'TOEFL_IBT', 'TOEFL_PBT', 'PTE', 'WSU_PT', 'VEPT', 'VSTEP', 'PEIC', 'Aptis_BC', 'EAP4', 'EAP5', 'Exempted', 'Exempted+IELTS5.5']

// Các mức Adhoc Discount để chọn (0 = không giảm)
export const ADHOC_DISCOUNT_OPTIONS = [0, 25, 30, 50, 70, 75, 90, 100]

// 3 cột checkbox của form. `group` = key nhóm trong studentProfileSchema, `key` = key trường trong nhóm đó.
// Nhãn hiển thị là mã ngắn như hình mẫu (không phải nhãn đầy đủ trong schema).
export const APPLICATION_CHECK_COLUMNS = [
  {
    title: 'Apply for Scholarship',
    group: 'scholarship',
    items: [
      { key: 'ExcellentGraduate', label: 'Excellent Graduate' },
      { key: 'EnglishScholarship', label: 'English Scholarship' },
      { key: 'IsbAlumni', label: 'ISB Alumni' },
      { key: 'UehAlumni', label: 'UEH Alumni' },
      { key: 'GoldPartner', label: 'Gold Partner' },
      { key: 'PlatinumPartner', label: 'Platinum Partner' },
    ],
  },
  {
    title: 'Pre MBA',
    group: 'preMba',
    items: [
      { key: 'PoA', label: 'PoA' },
      { key: 'PoB', label: 'PoB' },
      { key: 'PoE', label: 'PoE' },
      { key: 'PoF', label: 'PoF' },
      { key: 'PoM', label: 'PoM' },
      { key: 'PoMA', label: 'PoMA' },
    ],
  },
  {
    title: 'Exemption',
    group: 'exemption',
    items: [
      { key: 'CPM', label: 'CPM' },
      { key: 'ECO', label: 'ECO' },
      { key: 'FRDM', label: 'FRDM' },
      { key: 'IBE', label: 'IBE' },
      { key: 'MIS', label: 'MIS' },
      { key: 'SMM', label: 'SMM' },
    ],
  },
]

// Ô Sub Band: 4 ô nhỏ trên cùng một hàng, mỗi ô lưu thành số riêng trong objEng (SubBandL/R/W/S) để truy vấn từng điểm.
export const SUB_BAND_FIELDS = [
  { model: 'subBandL', label: 'L' },
  { model: 'subBandR', label: 'R' },
  { model: 'subBandW', label: 'W' },
  { model: 'subBandS', label: 'S' },
]

// Giới hạn độ dài ô nhập tên (FullName tối đa 500 ký tự theo studentJson)
export const APPLICATION_NAME_MAX = 240
