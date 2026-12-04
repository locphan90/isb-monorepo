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
  // Admission / Student Advisor / Accounting chỉ dùng đúng 1 trang Student List -> không có menu con, bấm là vào thẳng danh sách.
  // Bộ icon action của từng menu khai ở data/schemas/studentActions.js (menuStudentActions).
  { key: 'admission', label: 'Admission', icon: 'mdiAccountSchool', path: '/Admission/Student-List', studentList: true },
  {
    key: 'registrar', label: 'Registrar', icon: 'mdiBookEducation',
    children: [
      {
        key: 'registrar-student-list', label: 'Student List', icon: 'mdiAccountSchool', path: '/Registrar/Student-List',
        studentList: true, // menu có trang danh sách sinh viên -> hiện trong Access management > Student Data Display
      },
      // Tạm ẩn: việc nhập sinh viên mới nay làm bằng form Add Application ở menu Admission.
      // Muốn dùng lại thì bỏ comment (API /api/students/create hiện yêu cầu quyền nút add_application của Admission).
      // {
      //   key: 'registrar-student-add', label: 'Add Student', icon: 'mdiAccountPlus', path: '/Registrar/Student-Add',
      // },
    ],
  },
  { key: 'student-advisor', label: 'Student Advisor', icon: 'mdiAccountMultiple', path: '/StudentAdvisor/Student-List', studentList: true },
  // Giữ key cũ `accounting-student-list` để quyền menu / nút đã cấp và cấu hình hiển thị dữ liệu của Accounting không bị mất.
  { key: 'accounting-student-list', label: 'Accounting', icon: 'mdiCurrencyUsd', path: '/Accounting/Student-List', studentList: true },
  { key: 'hemis', label: 'HEMIS', icon: 'mdiFileAccount', path: '/' },
]