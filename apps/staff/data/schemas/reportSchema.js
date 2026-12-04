// Khai báo hằng số cho báo cáo dùng chung (chỉ khai báo, không có logic).
// File này server cũng import nên không import gì từ Vue/Nuxt.

export const REPORT_HEADER_SLOTS = 7      // số ô thông tin đầu báo cáo (tên trường, địa chỉ, tiêu đề...)
export const REPORT_SIGN_SLOTS = 3        // số ô chữ ký mỗi bên (trái / phải) ở cuối báo cáo
export const REPORT_ALIGNS = ['left', 'center', 'right']
export const REPORT_ORIENTATIONS = ['portrait', 'landscape']
export const REPORT_MAX_ROWS = 5000       // số dòng tối đa mặc định của một báo cáo
export const REPORT_HARD_MAX_ROWS = 19999 // trần cứng (hàm SQL run_report_query giới hạn 20000)
export const REPORT_TEXT_MAX = 300        // độ dài tối đa một ô văn bản (đầu/cuối báo cáo)
export const REPORT_SIGN_GAP_MM = 25      // khoảng trống để ký tên (mm)
export const REPORT_COLUMN_TYPES = ['text', 'int', 'number', 'money', 'date', 'bool']

// Hàm SQL chạy câu SELECT (xem sql/20261119_report_runner.sql)
export const REPORT_RPC = 'run_report_query'
