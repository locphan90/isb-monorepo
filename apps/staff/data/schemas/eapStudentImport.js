// Khai báo cho Import EAP Student (System > Test). Chỉ khai báo, dùng ở cả trình duyệt lẫn server.
export const EAP_DOMAIN = 'EAP'
export const EAP_IMPORT_MENU_KEY = 'test-page'
export const EAP_IMPORT_BATCH = 300 // số sinh viên mỗi lần gọi API
export const EAP_IMPORT_EXTRA_KEY = 'ImportExtra' // khóa trong obj_json chứa dữ liệu chưa có trường chính thức

// Các cột được dùng (header KHÔNG tô đỏ trong file). Khóa = tên nội bộ, giá trị = tên cột (so khớp không phân biệt hoa thường).
export const EAP_COLUMNS = {
  mssv: 'MSSV',
  lastName: 'Last Name',
  firstName: 'First Name',
  fullName: 'Full Name',
  program: 'Program',
  sex: 'Sex',
  dob: 'DOB',
  birthPlace: 'Place of birth (sau sáp nhập)',
  idNo: 'CMND/CCCD',
  phone: 'Phone (data)',
  schoolMail: 'Student Email',
  privateMail: 'Private email',
  parentPhone: "Parents' Phone No.",
  parentMail: "Parents' email",
  schoolRaw: 'High school - Data từ EMS',
  schoolName: 'High school - Tên trường',
  schoolProvince: 'High school - Tỉnh',
  scoreType: 'Academic Score Type',
  score: 'Academic Score',
  testDate: 'English Test Date',
  testScore: 'English Overall Score',
  testDetails: 'English Test Details',
}

// Các khóa được phép nằm trong ImportExtra (server lọc theo danh sách này)
export const EAP_EXTRA_FIELDS = [
  'PlaceOfBirth', 'ParentEmail', 'HighSchoolRaw', 'HighSchoolProvince', 'AcademicScoreType', 'AcademicScore',
  'DOBRaw', 'IDNoRaw', 'PhoneRaw', 'ParentPhoneRaw', 'SchoolMailRaw', 'PersonalmailRaw', 'ParentEmailRaw',
  'EngTestDateRaw', 'EnglishScoreRaw', 'EnglishDetailsRaw',
]
