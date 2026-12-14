export const menuItems = [
  { key: 'dashboard', label: 'Dashboard', icon: 'mdiViewDashboard', path: '/', public: true },
  {
    key: 'system', label: 'System', icon: 'mdiCog', children: [
      { key: 'user-manager', label: 'User Manager', icon: 'mdiAccountMultiple', path: '/System/User-Manager' },
      { key: 'system-student-display', label: 'Student Data Display', icon: 'mdiEyeSettingsOutline', path: '/System/Student-Display', },
      { key: 'system-student-self-edit', label: 'Student Self-Edit', icon: 'mdiAccountEdit', path: '/System/Student-Self-Edit' },
      { key: 'test-page', label: 'Test', icon: 'mdiHeadQuestion', path: '/System/Test-Page' },
      { key: 'student-folder-test', label: 'Student Folder Test', icon: 'mdiFolderPlus', path: '/System/Student-Folder-Test' },
    ]
  },
  {
    key: 'setting', label: 'Setting', icon: 'mdiDatabaseSettings',
    children: [
      { key: 'system-subjects', label: 'Required Subjects', icon: 'mdiBookMultiple', path: '/Setting/Subjects', },
      { key: 'academic-lecturer-profile', label: 'Lecturer Profile', icon: 'mdiAccountTie', path: '/Setting/Lecturer-Profile' },
      { key: 'academic-rate', label: 'Rates', icon: 'mdiCashMultiple', path: '/Setting/Rate-Form' },
      { key: 'academic-subject', label: 'Subjects', icon: 'mdiBookOpenPageVariant', path: '/Setting/Subject-Form' },
      { key: 'setting-corporate-rate', label: 'Corporate Rate', icon: 'mdiDomain', path: '/Setting/Corporate-Rate' },
      { key: 'setting-license-fee', label: 'License Fee', icon: 'mdiCertificate', path: '/Setting/License-Fee' },
    ],
  },
  {
    // Gom các trang cấu hình quyền truy cập/hiển thị dữ liệu. Giữ nguyên key và path của từng mục
    // để quyền đã cấp trong User Manager và đường dẫn trang không bị ảnh hưởng.
    key: 'access-management', label: 'Access management', icon: 'mdiShieldAccount',
    children: [
      // Quản lý quyền menu/nút cho user (không gồm SYS / SYSADMIN, không có System / Access management trong cây quyền)
      { key: 'access-menu', label: 'Access Menu', icon: 'mdiShieldKey', path: '/AccessManagement/Access-Menu' },
    ],
  },
  {
    key: 'academic-admin', label: 'Academic Admin', icon: 'mdiHumanMaleBoard', path: '/AcademicAdmin/Academic-Admin',
    children: [
      { key: 'academic-course-create', label: 'Create Course', icon: 'mdiBookPlus', path: '/AcademicAdmin/Course-Create' },
      { key: 'academic-course-schedule', label: 'Course Schedule', icon: 'mdiCalendarMonth', path: '/AcademicAdmin/Course-Schedule' },
    ]
  },
  // Registrar / Student Advisor / Accounting chỉ dùng đúng 1 trang Student List -> không có menu con, bấm là vào thẳng danh sách.
  // Bộ icon action của từng menu khai ở data/schemas/studentActions.js (menuStudentActions).
  // Admission gồm 2 menu con. Offer Manager GIỮ key cũ `admission` (quyền menu / nút đã cấp và cấu hình Student Data Display
  // của Admission đều theo key này, studentActions.js cũng khai theo key này). Menu cha là key mới `admission-group`:
  // cần tick lại "Admission" ở User Manager / Access Menu (tick cha tự tick luôn các menu con).
  {
    key: 'admission-group', label: 'Admission', icon: 'mdiAccountSchool', path: '/Admission/Student-List',
    children: [
      { key: 'admission', label: 'Offer Manager', icon: 'mdiFileSign', path: '/Admission/Student-List', studentList: true },
      // Pre-Offer Manager có danh sách riêng (cột cố định, API /api/pre-offer) nên KHÔNG đánh dấu studentList
      // (không cần cấu hình Student Data Display).
      { key: 'admission-pre-offer', label: 'Pre-Offer Manager', icon: 'mdiAccountClock', path: '/Admission/Pre-Offer-List' },
    ],
  },
  // Giữ key cũ `registrar-student-list` (pages/Registrar/*, studentActions.js, quyền đã cấp và cấu hình hiển thị dữ liệu đều dùng key này).
  { key: 'registrar-student-list', label: 'Registrar', icon: 'mdiBookEducation', path: '/Registrar/Student-List', studentList: true },
  { key: 'student-advisor', label: 'Student Advisor', icon: 'mdiAccountMultiple', path: '/StudentAdvisor/Student-List', studentList: true },
  // Giữ key cũ `accounting-student-list` để quyền menu / nút đã cấp và cấu hình hiển thị dữ liệu của Accounting không bị mất.
  { key: 'accounting-student-list', label: 'Accounting', icon: 'mdiCurrencyUsd', path: '/Accounting/Student-List', studentList: true },
  { key: 'hemis', label: 'HEMIS', icon: 'mdiFileAccount', path: '/' },
]