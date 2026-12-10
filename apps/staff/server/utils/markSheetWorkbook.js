// Dựng file Excel "MarkSheet" của một khóa theo mẫu của người dùng:
//   Dòng 1: "Course" | tên khóa;  Dòng 2: Student ID | ID Stage 2 | Full Name | A1 | A2 | A3 | A4 | Grade | Class | Email | DOB | Company | Position
//   Từ dòng 3: mỗi sinh viên một dòng; ID Stage 2, A1..A4, Grade để trống.
import ExcelJS from 'exceljs'

const THIN = { style: 'thin' }
const BORDER = { top: THIN, left: THIN, bottom: THIN, right: THIN }
const serif = (extra = {}) => ({ name: 'Times New Roman', size: 12, bold: true, ...extra })
const sans = (extra = {}) => ({ name: 'Arial', size: 10, ...extra })

// align: căn ngang của dữ liệu trong cột (tiêu đề luôn căn giữa)
const COLUMNS = [
  { header: 'Student ID', width: 13, align: 'center' },
  { header: 'ID Stage 2', width: 13, align: 'center' },
  { header: 'Full Name', width: 30, align: 'left' },
  { header: 'A1', width: 13, align: 'center' },
  { header: 'A2', width: 13, align: 'center' },
  { header: 'A3', width: 13, align: 'center' },
  { header: 'A4', width: 13, align: 'center' },
  { header: 'Grade', width: 11, align: 'center' },
  { header: 'Class', width: 11, align: 'center' },
  { header: 'Email', width: 36, align: 'left' },
  { header: 'DOB', width: 12, align: 'center' },
  { header: 'Company', width: 30, align: 'left' },
  { header: 'Position', width: 30, align: 'left' },
]

// model: kết quả buildMarkSheetModel -> Buffer (nội dung file .xlsx)
export const buildMarkSheetWorkbook = async (model) => {
  const wb = new ExcelJS.Workbook()
  wb.creator = 'ISB'
  wb.created = new Date()
  const ws = wb.addWorksheet('MarkSheet')
  ws.columns = COLUMNS.map((c) => ({ width: c.width }))

  ws.getCell('A1').value = 'Course'
  ws.getCell('A1').font = serif({ size: 14 })
  ws.getCell('B1').value = model.courseName
  ws.getCell('B1').font = serif({ size: 14 })

  const head = ws.getRow(2)
  COLUMNS.forEach((c, i) => {
    const cell = head.getCell(i + 1)
    cell.value = c.header
    cell.font = serif()
    cell.alignment = { horizontal: 'center', vertical: 'middle' }
    cell.border = BORDER
  })

  model.rows.forEach((r, i) => {
    const row = ws.getRow(3 + i)
    const values = [r.studentId, '', r.fullName, '', '', '', '', '', r.klass, r.email, r.dob, r.company, r.position]
    values.forEach((v, j) => {
      const cell = row.getCell(j + 1)
      cell.value = v === '' ? null : v
      cell.font = sans()
      cell.border = BORDER
      cell.alignment = { horizontal: COLUMNS[j].align, vertical: 'middle' }
    })
    row.getCell(11).numFmt = 'dd-mmm-yy'
  })

  ws.views = [{ state: 'frozen', ySplit: 2 }]
  ws.autoFilter = { from: { row: 2, column: 1 }, to: { row: 2, column: COLUMNS.length } }
  ws.pageSetup = {
    paperSize: 9, orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0,
    printTitlesRow: '1:2',
    margins: { left: 0.5, right: 0.5, top: 0.6, bottom: 0.6, header: 0.3, footer: 0.3 },
  }
  return Buffer.from(await wb.xlsx.writeBuffer())
}
