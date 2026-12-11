// Hàm THUẦN cho "MarkSheet" của một khóa (nút MarkSheet ở Academic Admin > Create Course): dựng các dòng cho file Excel
// (Student ID, ID Stage 2, Full Name, A1..A4, Grade, Class, Email, DOB, Company, Position). ID Stage 2, A1..A4 và Grade để trống
// cho giảng viên nhập. Không import Vue / Nuxt / Supabase nên cả server lẫn trang đều dùng được.
import { sortStudentsForExam, parseDob } from './examListModel.js'

// Tên file an toàn: bỏ dấu tiếng Việt, ký tự lạ -> '_'
export const safeFileBase = (name) => String(name || '')
  .normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D')
  .replace(/[^A-Za-z0-9._-]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 80)

export const markSheetFileName = (courseName) => `MarkSheet_${safeFileBase(courseName) || 'course'}.xlsx`

const text = (v) => String(v ?? '').trim()

// MSSV toàn chữ số (không số 0 đầu) -> số, để Excel không báo "số lưu dạng văn bản"; còn lại giữ nguyên chuỗi
export const studentId = (mssv) => {
  const t = text(mssv)
  return /^[1-9]\d{0,14}$/.test(t) ? Number(t) : t
}

// students: [{ mssv, full_name, klass, email, dob, company, position }] -> { fileName, courseName, rows }
// Sắp theo TÊN rồi họ tên (cùng thứ tự với List for exam).
export const buildMarkSheetModel = ({ courseName, students }) => ({
  fileName: markSheetFileName(courseName),
  courseName: text(courseName),
  rows: sortStudentsForExam(students).map((s) => ({
    studentId: studentId(s.mssv),
    fullName: text(s.full_name),
    klass: text(s.klass),
    email: text(s.email),
    dob: parseDob(s.dob),
    company: text(s.company),
    position: text(s.position),
  })),
})
