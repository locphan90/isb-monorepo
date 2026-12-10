// Dựng file Excel "Danh sách sinh viên" của một khóa (nút Students ở Create Course).
//   Đầu file: DANH SÁCH SINH VIÊN LỚP <khóa>, Môn học, Thời gian; sau đó bảng:
//   STT | MSSV | Họ và tên | Ngày sinh | Giới tính | Email trường | Số điện thoại | Ghi chú; cuối bảng: Tổng số sinh viên.
import ExcelJS from 'exceljs'

const THIN = { style: 'thin' }
const BORDER = { top: THIN, left: THIN, bottom: THIN, right: THIN }
const font = (extra = {}) => ({ name: 'Arial', size: 10, ...extra })

const COLUMNS = [
  { header: 'STT', width: 6, align: 'center' },
  { header: 'MSSV', width: 13, align: 'center' },
  { header: 'Họ và tên', width: 30, align: 'left' },
  { header: 'Ngày sinh', width: 13, align: 'center' },
  { header: 'Giới tính', width: 11, align: 'center' },
  { header: 'Email trường', width: 36, align: 'left' },
  { header: 'Số điện thoại', width: 16, align: 'left' },
  { header: 'Ghi chú', width: 24, align: 'left' },
]

// info: { courseName, subject, startDate, endDate } (ngày dạng 'YYYY-MM-DD'); rows: kết quả buildStudentListRows -> Buffer (.xlsx)
export const buildStudentListWorkbook = async ({ info, rows }) => {
  const wb = new ExcelJS.Workbook()
  wb.creator = 'ISB'
  wb.created = new Date()
  const ws = wb.addWorksheet('Students')
  ws.columns = COLUMNS.map((c) => ({ width: c.width }))
  const last = COLUMNS.length

  const dmy = (iso) => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso || '')); return m ? `${m[3]}/${m[2]}/${m[1]}` : '' }
  const titles = [
    { text: `DANH SÁCH SINH VIÊN LỚP ${info.courseName}`, size: 14, bold: true },
    { text: `Môn học: ${info.subject || ''}`, size: 11 },
    { text: `Thời gian: ${dmy(info.startDate)} – ${dmy(info.endDate)}`, size: 10 },
  ]
  titles.forEach((t, i) => {
    ws.mergeCells(i + 1, 1, i + 1, last)
    const cell = ws.getCell(i + 1, 1)
    cell.value = t.text
    cell.font = font({ size: t.size, bold: !!t.bold })
    cell.alignment = { horizontal: 'center', vertical: 'middle' }
  })

  const HEAD = 5
  const head = ws.getRow(HEAD)
  COLUMNS.forEach((c, i) => {
    const cell = head.getCell(i + 1)
    cell.value = c.header
    cell.font = font({ bold: true })
    cell.alignment = { horizontal: 'center', vertical: 'middle' }
    cell.border = BORDER
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE2E8F0' } }
  })

  rows.forEach((r, i) => {
    const row = ws.getRow(HEAD + 1 + i)
    const values = [i + 1, r.mssv, r.fullName, r.dob, r.gender, r.email, r.phone, '']
    values.forEach((v, j) => {
      const cell = row.getCell(j + 1)
      cell.value = v === '' ? null : v
      cell.font = font()
      cell.border = BORDER
      cell.alignment = { horizontal: COLUMNS[j].align, vertical: 'middle' }
    })
    row.getCell(4).numFmt = 'dd/mm/yyyy'
  })

  const totalRow = ws.getRow(HEAD + rows.length + 2)
  totalRow.getCell(1).value = `Tổng số sinh viên: ${rows.length}`
  totalRow.getCell(1).font = font({ bold: true })

  ws.views = [{ state: 'frozen', ySplit: HEAD }]
  ws.pageSetup = {
    paperSize: 9, orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0,
    printTitlesRow: `${HEAD}:${HEAD}`,
    margins: { left: 0.5, right: 0.5, top: 0.6, bottom: 0.6, header: 0.3, footer: 0.3 },
  }
  return Buffer.from(await wb.xlsx.writeBuffer())
}
