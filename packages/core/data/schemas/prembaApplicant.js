// Khai báo form ĐĂNG KÝ PRE-MBA của người đăng ký (app sinh viên: /premba-register). Chỉ khai báo, không có logic —
// hàm xử lý ở data/transformers/prembaApplicant.js. Dùng cả ở trình duyệt lẫn server nên không import Vue / Nuxt.
//
// Các trường giống form "Edit PRE-MBA Application" của Pre-Offer Manager (staff), TRỪ những ô do staff quản lý:
//   - Adhoc Discount (giảm giá) và các ô Pre-MBA (PoE, PoF, PoM, PoMA, PoSM, PoAM, PoSB): người đăng ký không nhập / không thấy.
// Muốn mở thêm ô cho người đăng ký: thêm vào đây VÀ vào hàm premba_applicant_keys() trong
// apps/staff/sql/20261218_premba_registration.sql (DB chỉ nhận đúng các khóa trong hàm đó).
//
// key     : tên trong form      jsonKey : khóa trong tbl_student.obj_json.objProfile
// type    : 'text' | 'date' | 'select' | 'email'      readOnly : hiện nhưng không sửa (email lấy từ lời mời, không nhận từ client)

export const PREMBA_APPLICANT_FIELDS = [
  { key: 'fullName', jsonKey: 'FullName', label: 'Full Name', type: 'text', required: true },
  { key: 'dob', jsonKey: 'DOB', label: 'DOB', type: 'date' },
  { key: 'gender', jsonKey: 'Gender', label: 'Gender', type: 'select', options: ['Male', 'Female'] },
  { key: 'phoneNo', jsonKey: 'PhoneNo', label: 'Phone No', type: 'text' },
  { key: 'email', jsonKey: 'Personalmail', label: 'Email', type: 'email', readOnly: true },
  { key: 'entryDate', jsonKey: 'EntryDate', label: 'Entry Date', type: 'date' },
  { key: 'university', jsonKey: 'GradFrom', label: 'University', type: 'text' },
  { key: 'major', jsonKey: 'Major', label: 'Major', type: 'text' },
  { key: 'idNo', jsonKey: 'IDNo', label: 'ID No', type: 'text' },
  { key: 'address', jsonKey: 'RegAddress', label: 'Address', type: 'text' },
]

// Trang người đăng ký (khớp apps/student/config/menu.js)
export const PREMBA_REGISTER_PATH = '/premba-register'

// Giới hạn độ dài (khớp DB: premba_submit_registration)
export const PREMBA_NAME_MAX = 240
export const PREMBA_TEXT_MAX = 500

// Status bản ghi PREMBA mà người đăng ký còn sửa được (30 = Prospect; xem apps/staff/data/schemas/studentStatus.js)
export const PREMBA_EDITABLE_STATUS = 30
