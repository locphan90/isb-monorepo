// Hàm THUẦN cho "Import grades" của một khóa (nút Import grades ở Academic Admin > Create Course):
// kiểm tra tên khóa trong file, đọc ô điểm / Grade, dựng danh sách dòng sẽ ghi vào tbl_grade và danh sách dòng bị bỏ qua (kèm lý do).
// Không import Vue / Nuxt / Supabase nên cả server lẫn trang đều dùng được.
import { GRADE_IMPORT_SCORE_KEYS, GRADE_IMPORT_GRADE_MAX } from '../schemas/courseSchema.js'

// Tên khóa so sánh không phân biệt hoa thường, bỏ khoảng trắng thừa
const normName = (s) => String(s ?? '').trim().replace(/\s+/g, ' ').toLowerCase()
export const sameCourseName = (fileCourseName, courseName) => {
  const a = normName(fileCourseName)
  return a !== '' && a === normName(courseName)
}

// MSSV trong ô: số -> chuỗi (không có dấu thập phân / mũ), chuỗi -> cắt khoảng trắng
export const normalizeMssv = (v) => {
  if (v === null || v === undefined) return ''
  if (typeof v === 'number') return Number.isFinite(v) ? (Number.isInteger(v) ? String(v) : '') : ''
  return String(v).trim()
}

// Ô điểm -> { blank: true } | { value: số >= 0 } | { error: true }. Chấp nhận số, chuỗi số ("8.5", "8,5"). Ô trống = không đụng tới điểm cũ.
export const parseScoreCell = (v) => {
  if (v === null || v === undefined) return { blank: true }
  if (typeof v === 'number') return Number.isFinite(v) && v >= 0 ? { value: v } : { error: true }
  const t = String(v).trim()
  if (t === '') return { blank: true }
  if (!/^\d+([.,]\d+)?$/.test(t)) return { error: true }
  const n = Number(t.replace(',', '.'))
  return Number.isFinite(n) ? { value: n } : { error: true }
}

// Các hạng điểm của app. HD, D, C, P, F do APP tự điền theo tổng A1..A4 (hàm SQL calc_grade: >= 85 HD, >= 75 D, >= 65 C, >= 50 P, còn lại F);
// FNS, FCD, CF do ADMIN nhập sẵn ở cột Grade của file import (app không tự tính chúng).
export const GRADE_CODES = ['HD', 'D', 'C', 'P', 'F', 'FNS', 'FCD', 'CF']
// Hạng gõ không phân biệt hoa thường (hd, Fns...) -> viết hoa chuẩn; giá trị khác giữ nguyên như đã gõ
const canonicalGrade = (t) => (GRADE_CODES.includes(t.toUpperCase()) ? t.toUpperCase() : t)

// Ô Grade -> { blank: true } | { value: chuỗi } | { error: true }
export const parseGradeCell = (v) => {
  if (v === null || v === undefined) return { blank: true }
  const t = String(v).trim()
  if (t === '') return { blank: true }
  return t.length <= GRADE_IMPORT_GRADE_MAX ? { value: canonicalGrade(t) } : { error: true }
}

// rows: [{ row, mssv, A1, A2, A3, A4, Grade }] (giá trị thô của ô) ->
//   { updates: [{ row, mssv, scores: { A1?, ... }, grade?, autoGrade? }], skipped: [{ row, mssv, reason }], blank }
// - Grade: ô Grade có giá trị (kể cả FNS / FCD / CF do admin nhập) thì ghi đúng giá trị đó (grade). Ô Grade trống HOẶC file không có cột Grade
//   mà dòng có điểm thì autoGrade = true: hàm SQL tự tính hạng từ tổng A1..A4 (điểm trong file cộng điểm đang lưu của các ô để trống).
// - Ô trống: giữ nguyên điểm đang có trong DB (chỉ ô có giá trị mới được ghi).
// - Dòng trống hết cả A1..A4 và Grade: không tính là lỗi, chỉ đếm vào `blank`.
// - Dòng sai (MSSV trống / trùng trong file, điểm không phải số, Grade quá dài): bỏ qua dòng đó và nói rõ lý do.
export const buildGradeImport = (rows) => {
  const updates = []
  const skipped = []
  const seen = new Map() // mssv -> số dòng đã dùng
  let blank = 0

  for (const r of rows) {
    const mssv = normalizeMssv(r.mssv)
    if (!mssv) { skipped.push({ row: r.row, mssv: '', reason: 'Student ID is empty.' }); continue }

    const scores = {}
    const bad = []
    for (const k of GRADE_IMPORT_SCORE_KEYS) {
      const c = parseScoreCell(r[k])
      if (c.error) bad.push(`${k} must be a number (0 or more)`)
      else if (!c.blank) scores[k] = c.value
    }
    const g = parseGradeCell(r.Grade)
    if (g.error) bad.push(`Grade must be at most ${GRADE_IMPORT_GRADE_MAX} characters`)
    if (bad.length) { skipped.push({ row: r.row, mssv, reason: `${bad.join('; ')}.` }); continue }

    if (!Object.keys(scores).length && g.blank) { blank++; continue }

    if (seen.has(mssv)) { skipped.push({ row: r.row, mssv, reason: `Duplicate Student ID (row ${seen.get(mssv)} was used).` }); continue }
    seen.set(mssv, r.row)

    const u = { row: r.row, mssv, scores }
    if (!g.blank) u.grade = g.value
    else if (Object.keys(scores).length) u.autoGrade = true
    updates.push(u)
  }
  return { updates, skipped, blank }
}

// Lỗi từ /api/course/import-grades -> câu tiếng Anh cho snackbar. COURSE_MISMATCH kèm tên khóa trong file (e.data.data.fileCourse).
const ERROR_MESSAGES = {
  COURSE_LOCKED: 'The grades of this course are locked. Nothing was imported.',
  FILE_REQUIRED: 'Please choose an Excel file (.xlsx).',
  FILE_TYPE_INVALID: 'The file must be an Excel file (.xlsx), exported from the MarkSheet button.',
  FILE_TOO_LARGE: 'The file is too large.',
  FILE_UNREADABLE: 'The file could not be read. Please use the .xlsx file exported from the MarkSheet button.',
  FILE_FORMAT_INVALID: 'This is not a MarkSheet file: cell A1 must be "Course" and B1 the course name.',
  FILE_HEADER_INVALID: 'The header row (row 2) must contain these columns: Student ID, A1, A2, A3, A4 (Grade is optional).',
  FILE_TOO_MANY_ROWS: 'The file has too many rows.',
  COURSE_NOT_FOUND: 'This course no longer exists. Please reload the list.',
  FORBIDDEN: 'You do not have permission to do this.',
  INVALID_PARAMS: 'Invalid data.',
  INVALID_COURSE: 'Invalid course.',
}

export const gradeImportErrorMessage = (e) => {
  const text = [e?.data?.statusMessage, e?.statusMessage, e?.message].filter(Boolean).join(' | ')
  if (text.includes('COURSE_MISMATCH')) {
    const d = e?.data?.data || {}
    return `This file is for course "${d.fileCourse || '?'}", not "${d.course || '?'}". Nothing was imported.`
  }
  const code = Object.keys(ERROR_MESSAGES).find((c) => text.includes(c))
  return code ? ERROR_MESSAGES[code] : 'Something went wrong. Please try again.'
}
