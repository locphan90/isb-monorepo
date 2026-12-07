// Dựng file Excel "Room booking" (Course Schedule > Room booking report): mỗi dòng là một buổi học có phòng.
// Cột: No., Date, Room, Class, Lecturer, Time. Sắp theo ngày, phòng, giờ bắt đầu.
// Dùng exceljs giống examListWorkbook (giữ viền, font, khổ giấy).
import ExcelJS from 'exceljs'

const THIN = { style: 'thin' }
const BORDER = { top: THIN, left: THIN, bottom: THIN, right: THIN }
const font = (extra = {}) => ({ name: 'Calibri', size: 11, ...extra })

const COLUMNS = [
  { header: 'No.', width: 6, align: 'center' },
  { header: 'Date', width: 13, align: 'center' },
  { header: 'Room', width: 14, align: 'center' },
  { header: 'Class', width: 34, align: 'left' },
  { header: 'Lecturer', width: 30, align: 'left' },
  { header: 'Time', width: 15, align: 'center' },
]

// 'YYYY-MM-DD' -> Date (UTC) để Excel hiện đúng ngày, không lệch múi giờ
const toExcelDate = (s) => {
  const [y, m, d] = s.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d))
}
const ddmmyyyy = (s) => `${s.slice(8, 10)}/${s.slice(5, 7)}/${s.slice(0, 4)}`

// start_time / end_time từ DB có thể là 'HH:MM:SS' -> 'HH:MM'
const hhmm = (t) => (t ? String(t).slice(0, 5) : '')
export const timeText = (start, end) => {
  const s = hhmm(start)
  const e = hhmm(end)
  if (!s) return ''
  return e ? `${s} - ${e}` : s
}

// rows: [{ date, start, end, room, className, lecturer }] (đã lọc, chưa cần sắp)
export const sortRoomRows = (rows) =>
  [...rows].sort((a, b) =>
    a.date.localeCompare(b.date) ||
    a.room.localeCompare(b.room, undefined, { numeric: true, sensitivity: 'base' }) ||
    hhmm(a.start).localeCompare(hhmm(b.start)) ||
    a.className.localeCompare(b.className))

export const roomReportFileName = (from, to) => `Room_Booking_${from.replaceAll('-', '')}_${to.replaceAll('-', '')}.xlsx`

// -> Buffer (nội dung file .xlsx)
export const buildRoomReportWorkbook = async ({ from, to, rows }) => {
  const wb = new ExcelJS.Workbook()
  wb.creator = 'ISB'
  wb.created = new Date()
  const ws = wb.addWorksheet('Room booking')
  ws.columns = COLUMNS.map((c) => ({ width: c.width }))

  ws.mergeCells('A1:F1')
  ws.getCell('A1').value = 'ROOM BOOKING LIST'
  ws.getCell('A1').font = font({ size: 16, bold: true })
  ws.getCell('A1').alignment = { horizontal: 'center' }
  ws.mergeCells('A2:F2')
  ws.getCell('A2').value = `From ${ddmmyyyy(from)} to ${ddmmyyyy(to)}`
  ws.getCell('A2').font = font({ size: 12, italic: true })
  ws.getCell('A2').alignment = { horizontal: 'center' }

  const HEAD = 4
  const head = ws.getRow(HEAD)
  COLUMNS.forEach((c, i) => {
    const cell = head.getCell(i + 1)
    cell.value = c.header
    cell.font = font({ bold: true })
    cell.alignment = { horizontal: 'center', vertical: 'middle' }
    cell.border = BORDER
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE2E8F0' } }
  })
  head.height = 22

  sortRoomRows(rows).forEach((r, i) => {
    const row = ws.getRow(HEAD + 1 + i)
    const values = [i + 1, toExcelDate(r.date), r.room, r.className, r.lecturer, timeText(r.start, r.end)]
    values.forEach((v, j) => {
      const cell = row.getCell(j + 1)
      cell.value = v
      cell.font = font()
      cell.border = BORDER
      cell.alignment = { horizontal: COLUMNS[j].align, vertical: 'middle' }
    })
    row.getCell(2).numFmt = 'dd/mm/yyyy'
  })

  ws.views = [{ state: 'frozen', ySplit: HEAD }]
  ws.autoFilter = { from: { row: HEAD, column: 1 }, to: { row: HEAD, column: COLUMNS.length } }
  ws.pageSetup = {
    paperSize: 9, orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0,
    printTitlesRow: `${HEAD}:${HEAD}`,
    margins: { left: 0.5, right: 0.5, top: 0.6, bottom: 0.6, header: 0.3, footer: 0.3 },
  }
  return Buffer.from(await wb.xlsx.writeBuffer())
}
