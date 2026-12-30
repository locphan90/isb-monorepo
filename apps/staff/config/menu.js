// Mỗi mục menu:
//   key       khóa của mục: là khóa PHÂN QUYỀN trong cây quyền (User Manager / Access Menu) và là khóa của PermBtn. ĐỔI key = mất quyền đã cấp.
//   domain    (tùy chọn) chỉ hiện / cho vào mục này với domain đang chọn của user: 'EAP', ['MBA', 'WSU'], hoặc loại trừ '!EAP' (mọi domain trừ EAP,
//             nên domain mới thêm sau vẫn thấy mục). Không có `domain` = mọi domain. Xem menuDomainAllows bên dưới.
//             Mỗi mục có key RIÊNG nên có node phân quyền và nút (PermBtn) riêng; cây phân quyền chỉ hiện mục thuộc domain của user đang được phân quyền.
//   public    true = không cần quyền menu.   studentList  true = menu danh sách sinh viên (có cấu hình Student Data Display).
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
      { key: 'academic-rate', label: 'Rates', icon: 'mdiCashMultiple', path: '/Setting/Rate-Form', domain: '!EAP' },
      { key: 'academic-rate-eap', label: 'EAP-Rate', icon: 'mdiCashMultiple', path: '/Setting/EAP-Rate-Form', domain: 'EAP' },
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
      // Create Course có 2 trang theo domain, mỗi trang có quyền và nút RIÊNG (key khác nhau). Mục MBA giữ key cũ để quyền đã cấp không mất;
      // mọi domain trừ EAP dùng trang MBA-Create-Course (trước đây là Course-Create). Thêm trang cho domain khác: thêm mục mới có key riêng như
      // bên dưới và sửa `domain` của mục MBA cho khớp (vd ['!EAP', '!WSU']). Nút của trang EAP dùng PermBtn với COURSE_EAP_MENU_KEY.
      { key: 'academic-course-create', label: 'Create Course', icon: 'mdiBookPlus', path: '/AcademicAdmin/MBA-Create-Course', domain: '!EAP' },
      { key: 'academic-course-create-eap', label: 'Create Course', icon: 'mdiBookPlus', path: '/AcademicAdmin/EAP-Create-Course', domain: 'EAP' },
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
      // TẠM (demo dữ liệu cũ EAP): xóa dòng này khi bỏ Import Grade
      { key: 'admission-import-grade', label: 'Import Grade', icon: 'mdiFileUpload', path: '/Admission/Import-Grade', domain: 'EAP' },
    ],
  },
  // Giữ key cũ `registrar-student-list` (pages/Registrar/*, studentActions.js, quyền đã cấp và cấu hình hiển thị dữ liệu đều dùng key này).
  { key: 'registrar-student-list', label: 'Registrar', icon: 'mdiBookEducation', path: '/Registrar/Student-List', studentList: true },
  // Student List GIỮ key cũ `student-advisor` (quyền đã cấp, cấu hình hiển thị dữ liệu theo key này);
  // menu cha là key mới `student-advisor-group`: cần tick lại ở User Manager / Access Menu.
  {
    key: 'student-advisor-group', label: 'Student Advisor', icon: 'mdiAccountMultiple', path: '/StudentAdvisor/Student-List',
    children: [
      { key: 'student-advisor', label: 'Student List', icon: 'mdiAccountMultiple', path: '/StudentAdvisor/Student-List', studentList: true },
      { key: 'student-advisor-enrollment', label: 'Enrollment', icon: 'mdiAccountPlus', path: '/StudentAdvisor/Enrollment' },
    ],
  },
  // Giữ key cũ `accounting-student-list` để quyền menu / nút đã cấp và cấu hình hiển thị dữ liệu của Accounting không bị mất.
  { key: 'accounting-student-list', label: 'Accounting', icon: 'mdiCurrencyUsd', path: '/Accounting/Student-List', studentList: true },
  { key: 'hemis', label: 'HEMIS', icon: 'mdiFileAccount', path: '/' },
]

// ── Hàm thuần xử lý menu (dùng ở layout, middleware, cây phân quyền; không phụ thuộc Vue / Nuxt) ─────────────────────────────

// Luật domain của mục (xem chú thích đầu file) so với domain hiện tại của user.
// - không có luật -> mọi domain; có luật mà user chưa có domain -> không cho.
// - '!X' loại trừ X; luật chỉ gồm loại trừ thì mọi domain khác đều được; luật có domain cụ thể thì domain phải nằm trong đó.
export const menuDomainAllows = (rule, domain) => {
  if (rule === undefined || rule === null || (Array.isArray(rule) && rule.length === 0)) return true
  if (!domain) return false
  const rules = [].concat(rule)
  if (rules.includes(`!${domain}`)) return false
  const positives = rules.filter((r) => !String(r).startsWith('!'))
  return positives.length === 0 || positives.includes(domain)
}

// Mục có hiện được với user không: quyền menu (theo key của mục) + luật domain
export const canShowMenuItem = (item, { canMenu, domain }) =>
  (item.public === true || canMenu(item.key)) && menuDomainAllows(item.domain, domain)

// Danh sách menu hiển thị ở sidebar: bỏ mục không đủ quyền / sai domain, nhóm không còn mục con và không có path thì ẩn
export const visibleMenu = (items, ctx) =>
  items
    .filter((item) => canShowMenuItem(item, ctx))
    .map((item) => (item.children ? { ...item, children: item.children.filter((sub) => canShowMenuItem(sub, ctx)) } : item))
    .filter((item) => !item.children || item.children.length > 0 || item.path)

// "EAP, ISP" / "EAP" -> ['EAP', 'ISP'] (cột Domain của user có thể ghi nhiều domain cách nhau bằng dấu phẩy)
export const parseDomainList = (text) => String(text ?? '').split(',').map((d) => d.trim()).filter(Boolean)

// Mô tả luật domain của mục để hiện trong cây phân quyền: 'EAP' -> 'EAP', ['MBA','WSU'] -> 'MBA, WSU', '!EAP' -> 'all except EAP'
export const menuDomainText = (rule) => {
  const rules = [].concat(rule ?? []).map(String)
  const positives = rules.filter((r) => !r.startsWith('!'))
  const negatives = rules.filter((r) => r.startsWith('!')).map((r) => r.slice(1))
  return [positives.join(', '), negatives.length ? `all except ${negatives.join(', ')}` : ''].filter(Boolean).join('; ')
}

// Các node của cây phân quyền cho user có các domain `domains`: mục có luật domain chỉ hiện khi MỘT trong các domain đó được vào mục (domains = null thì không lọc),
// và mục có luật domain được ghi chú domain ở nhãn (vd "Create Course (EAP)") để phân biệt hai mục cùng tên. Cây này chỉ để chọn quyền (key không đổi).
export const permissionTreeNodes = (items, domains = null) =>
  items
    .filter((item) => domains === null || !item.domain || domains.some((d) => menuDomainAllows(item.domain, d)))
    .map((item) => ({
      ...item,
      ...(item.domain ? { label: `${item.label} (${menuDomainText(item.domain)})` } : {}),
      ...(item.children ? { children: permissionTreeNodes(item.children, domains) } : {}),
    }))

const flatItems = (items) => items.flatMap((item) => [item, ...(item.children ? flatItems(item.children) : [])])
const normPath = (path) => (path.length > 1 ? path.replace(/\/+$/, '') : path)

// Trang `path` đang đứng sai domain thì trả về đường dẫn nên chuyển tới, ngược lại null (không cần chuyển):
//   - chỉ xét các mục có luật `domain` và trùng path; không có mục nào như vậy, hoặc có một mục cho phép domain này -> null;
//   - ưu tiên mục CÙNG label mà domain này được vào (và user có quyền, nếu truyền canMenu); không có thì về '/'.
export const menuRedirectForDomain = (path, domain, canMenu = () => true, items = menuItems) => {
  const all = flatItems(items)
  const here = all.filter((m) => m.path && m.domain && normPath(m.path) === normPath(path))
  if (!here.length || here.some((m) => menuDomainAllows(m.domain, domain))) return null
  const sibling = all.find(
    (m) => m.path && m.label === here[0].label && normPath(m.path) !== normPath(path) && canShowMenuItem(m, { canMenu, domain })
  )
  return sibling ? sibling.path : '/'
}

// Đường dẫn cũ của các trang đã đổi tên -> đường dẫn mới (link / bookmark cũ vẫn vào được)
export const legacyMenuPaths = { '/AcademicAdmin/Course-Create': '/AcademicAdmin/MBA-Create-Course' }

