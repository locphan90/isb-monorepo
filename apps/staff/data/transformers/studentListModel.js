// Hàm THUẦN cho file Excel "Danh sách sinh viên" của một khóa (nút Students ở Create Course): tên file và các dòng.
// Không import Vue / Nuxt / Supabase nên cả server lẫn trang đều dùng được.
import { parseDob } from './examListModel.js'
import { studentId } from './markSheetModel.js'

// Tên file an toàn: bỏ dấu tiếng Việt, ký tự lạ -> '_'
export const studentListFileName = (courseName) => {
  const base = String(courseName || '')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D')
    .replace(/[^A-Za-z0-9._-]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 80)
  return `DS_SinhVien_${base || 'course'}.xlsx`
}

const text = (v) => String(v ?? '').trim()

// students: [{ mssv, full_name, dob, gender, school_email, phone }] đã sắp xếp -> các dòng của bảng
export const buildStudentListRows = (students) =>
  (students || []).map((s) => ({
    mssv: studentId(s.mssv),
    fullName: text(s.full_name),
    dob: parseDob(s.dob),
    gender: text(s.gender),
    email: text(s.school_email),
    phone: text(s.phone),
  }))
