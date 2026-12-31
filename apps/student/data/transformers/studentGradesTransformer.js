// Hàm thuần cho trang Grades của sinh viên (không đụng Vue / mạng).

// 73.63 -> '73,63' (số kiểu Việt Nam, giống bảng điểm in); trống -> ''
export const formatScore = (n) => {
  if (n === null || n === undefined || n === '') return ''
  return Number(n).toLocaleString('vi-VN', { maximumFractionDigits: 2 })
}

// Các cột điểm của bảng (key khớp dữ liệu API /api/student/grades)
export const SCORE_COLUMNS = [
  { key: 'a1', label: 'A1' },
  { key: 'a2', label: 'A2' },
  { key: 'a3', label: 'A3' },
  { key: 'a4', label: 'A4' },
  { key: 'a5', label: 'A5', optional: true },
  { key: 'a6', label: 'A6', optional: true },
  { key: 'a7', label: 'A7', optional: true },
  { key: 'a8', label: 'A8', optional: true },
  { key: 'total', label: 'CourseTotal' },
]
