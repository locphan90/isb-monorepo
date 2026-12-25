// Khai báo cho Import EAP Student (System > Test). Chỉ khai báo, dùng ở cả trình duyệt lẫn server.
export const EAP_DOMAIN = 'EAP'
export const EAP_IMPORT_MENU_KEY = 'test-page'
export const EAP_IMPORT_BATCH = 300 // số sinh viên mỗi lần gọi API
export const EAP_IMPORT_EXTRA_KEY = 'ImportExtra' // khóa trong obj_json chứa dữ liệu chưa có trường chính thức

// Các cột được dùng (header KHÔNG tô đỏ trong file). Khóa = tên nội bộ, giá trị = tên cột (so khớp không phân biệt hoa thường).
export const EAP_COLUMNS = {
  mssv: 'MSSV',
  fullName: 'Full Name',
  status: 'Status',
  intake: 'Commencing intake',
  program: 'Program',
  cohort: 'Cohort',
  sex: 'Gender',
  dob: 'DOB',
  birthPlace: 'Place of Birth',
  idNo: 'CMND/CCCD',
  phone: 'Student phone',
  schoolMail: 'Student Email',
  privateMail: 'Private email',
  parentPhone: "Parents' Phone No.",
  parentMail: "Parents' email",
  schoolRaw: 'High school - Data từ EMS',
  scoreType: 'Academic Score Type',
  score: 'Academic Score',
  testDate: 'English Test Date',
  testScore: 'English Overall Score',
  testDetails: 'English Test Details',
  placementScore: 'Placement Test Score',
  placementDate: 'Placement Test Date',
  placementDetails: 'Placement Test Details',
  hbUeh: 'HB UEH',
  source: 'Nguồn TS',
  tuition: 'Tuition (ISB/Edufin)',
  offer: 'Offer',
}

// Cột Status trong file -> tbl_student.status. Ô trống -> 0-DELETED.
export const EAP_STATUS = {
  current: '1-CURRENT', deferred: '2-DEFER', completed: '4-COMPLETED',
  withdrawal: '3-WITHDRAWAL', 'withdrawal/expelled': '3-EXPELLED', 'withdrawal/rejected': '3-REJECTED',
}
export const EAP_STATUS_VALUES = ['0-DELETED', ...Object.values(EAP_STATUS)]

// Các khóa của một lần thi trong objEng.History (điểm hiện tại nằm ở chính objEng)
export const EAP_ATTEMPT_TEXT_FIELDS = ['EnglishTest', 'EnglishLevel', 'EngTestDate', 'Result']
export const EAP_ATTEMPT_NUMBER_FIELDS = ['SubBandL', 'SubBandR', 'SubBandW', 'SubBandS']
export const EAP_HISTORY_MAX = 50

// Các khóa được phép nằm trong ImportExtra (server lọc theo danh sách này)
export const EAP_EXTRA_FIELDS = [
  'PlaceOfBirth', 'Cohort', 'HighSchoolRaw', 'AcademicScoreType', 'AcademicScore', 'HBUEH', 'AdmissionSource', 'TuitionBy', 'Offer',
  'NoStatus', 'EntryDateRaw', 'DOBRaw', 'IDNoRaw', 'PhoneRaw', 'ParentPhoneRaw', 'SchoolMailRaw', 'PersonalmailRaw', 'ParentEmailRaw',
  'EngTestDateRaw', 'EnglishScoreRaw', 'EnglishDetailsRaw', 'PlacementScoreRaw', 'PlacementDateRaw', 'PlacementDetailsRaw',
]
