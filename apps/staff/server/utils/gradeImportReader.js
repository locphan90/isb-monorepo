// Đọc file MarkSheet (.xlsx) đã nhập điểm tay: dòng 1 "Course | <tên khóa>", dòng 2 là tiêu đề cột, từ dòng 3 mỗi sinh viên một dòng.
// Trả về { courseName, hasGradeColumn, rows: [{ row, mssv, A1, A2, A3, A4, Grade }] } (giá trị thô của ô, kiểm tra ở data/transformers/gradeImport.js).
// Cột tìm theo TÊN tiêu đề (không theo vị trí) nên người dùng thêm / đổi chỗ cột vẫn import được.
// Bắt buộc có Student ID, A1..A4; cột Grade KHÔNG bắt buộc (file không có cột Grade thì mọi dòng có điểm sẽ được app tự tính Grade).
import ExcelJS from 'exceljs'
import { GRADE_IMPORT_MAX_ROWS } from '~/data/schemas/courseSchema'

const bad = (code, status = 400) => createError({ statusCode: status, statusMessage: code })

// Giá trị ô exceljs -> số | chuỗi | null (ô công thức lấy kết quả, rich text nối lại, ô lỗi #N/A coi như trống)
const cellValue = (v) => {
  if (v === null || v === undefined) return null
  if (v instanceof Date) return v.toISOString().slice(0, 10)
  if (typeof v === 'object') {
    if (Array.isArray(v.richText)) return v.richText.map((p) => p.text).join('')
    if ('result' in v) return cellValue(v.result)
    if (v.text !== undefined) return cellValue(v.text)
    return null
  }
  return v
}

const NEEDED = { mssv: 'student id', A1: 'a1', A2: 'a2', A3: 'a3', A4: 'a4' }
const OPTIONAL = { Grade: 'grade' } // không có cột này thì Grade của mọi dòng coi như trống

export const readGradeSheet = async (buffer) => {
  const wb = new ExcelJS.Workbook()
  try {
    await wb.xlsx.load(buffer)
  } catch {
    throw bad('FILE_UNREADABLE')
  }
  const ws = wb.worksheets[0]
  if (!ws) throw bad('FILE_UNREADABLE')

  // Dòng 1: "Course" | tên khóa
  const label = String(cellValue(ws.getCell('A1').value) ?? '').trim().toLowerCase()
  const courseName = String(cellValue(ws.getCell('B1').value) ?? '').trim()
  if (label !== 'course' || !courseName) throw bad('FILE_FORMAT_INVALID')

  // Dòng 2: tiêu đề cột
  const header = new Map()
  ws.getRow(2).eachCell((cell, col) => {
    const name = String(cellValue(cell.value) ?? '').trim().toLowerCase()
    if (name && !header.has(name)) header.set(name, col)
  })
  const col = {}
  for (const [key, title] of Object.entries(NEEDED)) {
    if (!header.has(title)) throw bad('FILE_HEADER_INVALID')
    col[key] = header.get(title)
  }
  for (const [key, title] of Object.entries(OPTIONAL)) col[key] = header.get(title) // undefined nếu file không có cột
  if (ws.rowCount - 2 > GRADE_IMPORT_MAX_ROWS) throw bad('FILE_TOO_MANY_ROWS')

  const rows = []
  for (let r = 3; r <= ws.rowCount; r++) {
    const row = ws.getRow(r)
    const item = { row: r }
    let any = false
    for (const key of [...Object.keys(NEEDED), ...Object.keys(OPTIONAL)]) {
      const v = col[key] ? cellValue(row.getCell(col[key]).value) : null
      item[key] = v
      if (v !== null && String(v).trim() !== '') any = true
    }
    if (any) rows.push(item) // dòng trống hoàn toàn thì bỏ
  }
  return { courseName, rows, hasGradeColumn: !!col.Grade }
}
