// Ô filter cạnh ô tìm kiếm ở các danh sách sinh viên. Chỉ khai báo + hàm thuần; dùng ở cả trình duyệt lẫn server.
// Thêm filter cho menu / domain khác: khai thêm vào STUDENT_LIST_FILTERS.
// Điều kiện lọc của từng `key` viết ở hàm SQL student_list_filter_match (sql/20270101_student_list_filters.sql),
// nên `key` mới phải được thêm cả ở đó.
//   disabled: true = hiện trong danh sách nhưng chưa chọn được (chưa có điều kiện)

const MBA_FILTERS = [
  { key: 'english_below_65', label: 'English < 6.5' },
  { key: 'wz_scholarship', label: 'WZ Scholarship' },
  { key: 'going_to_wsu', label: 'Going to WSU', disabled: true },
  { key: 'graduated', label: 'Graduated' },
  { key: 'dropped', label: 'Dropped' },
  { key: 'deferred', label: 'Deferred' },
  { key: 'graduating', label: 'Graduating' },
  { key: 'incomplete_dossier', label: 'Incomplete Dossier' },
  { key: 'failed', label: 'Failed' },
  { key: 'pre_mba_required', label: 'Pre MBA Required' },
  { key: 'hemis', label: 'HEMIS', disabled: true },
]

const EAP_FILTERS = [
  { key: 'current', label: 'Current' }, // status nhóm 1
  { key: 'non_current', label: 'Non Current' }, // nhóm 2, 3, 4 (Defer, Drop, Graduated...)
]

// { [menuKey]: { [DOMAIN]: [filter] } }
export const STUDENT_LIST_FILTERS = {
  'student-advisor': { MBA: MBA_FILTERS, EAP: EAP_FILTERS },
}

// Menu / domain chưa khai -> [] (không hiện ô filter)
export const getStudentListFilters = (menuKey, domain) =>
  STUDENT_LIST_FILTERS[menuKey]?.[String(domain ?? '').trim().toUpperCase()] ?? []
