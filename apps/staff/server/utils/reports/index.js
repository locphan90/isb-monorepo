// server/utils/reports/index.js
// DANH SÁCH BÁO CÁO. Thêm báo cáo mới = tạo một file định nghĩa trong thư mục này (copy courseStudents.js, dùng defineReport)
// rồi thêm vào mảng REPORTS bên dưới.
//
// Mỗi báo cáo (defineReport) gồm:
//   key         mã báo cáo, trình duyệt chỉ gửi mã này (không gửi SQL)
//   menuKey     quyền MENU bắt buộc (khớp key trong config/menu.js); buttonKey: quyền NÚT (tùy chọn, nên có)
//   title       tên báo cáo (hiện ở khung xem)
//   sql         câu SELECT; tham số viết dạng :ten_tham_so (xem reportRunner.js)
//   params      { ten_tham_so: { type, required } } — client chỉ được gửi các tham số khai ở đây
//   columns     [{ key, label, type, align, weight }]; bỏ trống = lấy đúng tên cột của câu select
//   showIndex   thêm cột STT (mặc định true); totalLabel: dòng "Tổng số ...: N" dưới bảng (tùy chọn)
//   orientation 'portrait' | 'landscape';  maxRows: số dòng tối đa (mặc định 5000)
//   authorize   (tùy chọn) async (event, params) => access: tự kiểm quyền thay cho menuKey / buttonKey, dùng khi quyền phụ thuộc
//               tham số (vd báo cáo dùng chung cho nhiều menu); trả về { email, isSuper, ... } như requireAdminAccess
//   prepare     (tùy chọn) async ({ event, email, domains, access }, params) => ({ vars }): kiểm tra quyền dữ liệu
//               (vd khóa có thuộc domain của user không), trả vars để thay vào {token} của văn bản mặc định
//   sort        (tùy chọn) (rows) => rows: sắp xếp lại bằng JS (vd sắp theo tên tiếng Việt)
//   style       (tùy chọn) { headFill: '#rrggbb', headText: '#rrggbb' }: màu hàng tiêu đề cột của bảng
//   layout      { fileName, header: [7 ô; mỗi ô có thể thêm right / rightAlign / spaceBefore], footer: { left: [3], right: [3], gapMm, gapAfter } } — giá trị MẶC ĐỊNH,
//               người dùng vẫn sửa được trước khi xuất. Token: {today} {today_vn} {today_en} và các vars của prepare.
import { courseStudents } from './courseStudents'
import { courseGrades } from './courseGrades'
import { courseMoet } from './courseMoet'
import { studentGrades } from './studentGrades'

const REPORTS = [courseStudents, courseGrades, courseMoet, studentGrades]

const BY_KEY = new Map(REPORTS.map((r) => [r.key, r]))

// null nếu không có mã này
export const getReportDef = (key) => BY_KEY.get(String(key || '')) || null
