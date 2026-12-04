// Khai báo trang Access management > Access Menu.
// File này dùng cả ở trình duyệt lẫn server nên không import gì từ Vue/Nuxt.

export const ACCESS_MENU_KEY = 'access-menu' // khớp key trong config/menu.js

// Rank luôn thấy hết (khớp usePermission.js / authGuards.js): không hiện, không sửa được ở trang này
export const ADMIN_RANKS = ['SYS', 'SYSADMIN']

// Hai nhóm menu KHÔNG được cấp / thu hồi ở trang này (kể cả menu con của chúng).
// Chỉ SYS / SYSADMIN cấp được những menu này, qua System > User Manager.
export const EXCLUDED_MENU_ROOTS = ['system', 'access-management']
