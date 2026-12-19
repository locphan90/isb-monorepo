// Menu của site sinh viên (thứ tự hiển thị ở sidebar). Thêm mục mới: thêm một dòng ở đây + một trang trong pages/.
// access: 'premba' = chỉ hiện với người được gửi link đăng ký PRE-MBA (session có role 'premba' hoặc prembaInvite); người đó (role 'premba') chỉ thấy mục này.
export const menuItems = [
  { key: 'profile', label: 'Profile', icon: 'mdiAccountCircleOutline', path: '/profile' },
  { key: 'schedule', label: 'Schedule', icon: 'mdiCalendarMonth', path: '/schedule' },
  { key: 'request', label: 'Request', icon: 'mdiFileDocumentEditOutline', path: '/request' },
  { key: 'enrollment', label: 'Enrollment', icon: 'mdiSchoolOutline', path: '/enrollment' },
  { key: 'premba-register', label: 'PRE-MBA Registration', icon: 'mdiAccountPlusOutline', path: '/premba-register', access: 'premba' },
  // { key: 'grades', label: 'Grades', icon: 'mdiClipboardListOutline', path: '/grades' },
]
