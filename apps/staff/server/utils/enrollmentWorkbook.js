// Theo mẫu StudentList_Template.xlsx (sheet StudentList): B5 Course, B6 Lecturer, tiêu đề dòng 8, dữ liệu từ dòng 9.
// Email Stage 1 = SchoolMail; Email Stage 2 tạm để trống.
import ExcelJS from 'exceljs'

const collator = new Intl.Collator('vi', { sensitivity: 'base' })
const given = (s) => String(s.fullName || '').trim().split(/\s+/).pop() || ''

export const buildEnrollmentWorkbook = async ({ courseName, lecturer, students }) => {
  const wb = new ExcelJS.Workbook()
  const ws = wb.addWorksheet('StudentList')
  ws.columns = [13, 14, 31.5, 32, 27.25].map((width) => ({ width }))
  const put = (ref, value, extra = {}) => {
    const cell = ws.getCell(ref)
    cell.value = value
    cell.font = { name: 'Arial', size: 12, ...extra.font }
    if (extra.alignment) cell.alignment = extra.alignment
  }
  const label = { font: { bold: true }, alignment: { horizontal: 'right' } }
  put('B5', 'Course:', label)
  put('C5', courseName)
  put('B6', 'Lecturer:', label)
  put('C6', lecturer)
  ;['Student ID', 'Klass', 'Full Name', 'Email Stage 1', 'Email Stage 2'].forEach((h, i) =>
    put(`${'ABCDE'[i]}8`, h, { font: { bold: true }, alignment: { horizontal: 'center' } }))
  ;[...students]
    .sort((a, b) => collator.compare(given(a), given(b)) || collator.compare(a.fullName, b.fullName))
    .forEach((s, i) => [s.mssv, s.klass, s.fullName, s.schoolMail, ''].forEach((v, c) => put(`${'ABCDE'[c]}${i + 9}`, v)))
  return Buffer.from(await wb.xlsx.writeBuffer())
}
