// Dựng file Excel "Room booking" (Course Schedule > Room booking report): mỗi dòng là một buổi học có phòng.
// Cột (theo mẫu đăng ký phòng): Room, Booking Date, From, To, Booker, Phone, Email, Host, Title, Description.
// Booker / Phone / Email do người xuất điền ở hộp thoại; Host = giảng viên; Title = ghi chú của buổi học (note);
// Description = số học viên của khóa. Sắp theo ngày, phòng, giờ bắt đầu.
import ExcelJS from 'exceljs'

const THIN = { style: 'thin' }
const BORDER = { top: THIN, left: THIN, bottom: THIN, right: THIN }
const font = (extra = {}) => ({ name: 'Calibri', size: 11, ...extra })

const COLUMNS = [
  { header: 'Room', width: 10, align: 'left' },
  { header: 'Booking Date', width: 14, align: 'right' },
  { header: 'From', width: 8, align: 'right' },
  { header: 'To', width: 8, align: 'right' },
  { header: 'Booker', width: 18, align: 'left' },
  { header: 'Phone', width: 14, align: 'left' },
  { header: 'Email', width: 28, align: 'left' },
  { header: 'Host', width: 26, align: 'left' },
  { header: 'Title', width: 30, align: 'left' },
  { header: 'Description', width: 16, align: 'left' },
]

// 'YYYY-MM-DD' -> Date (UTC) để Excel hiện đúng ngày, không lệch múi giờ
// 'YYYY-MM-DD' -> 'dd/mm/yyyy' (chuỗi, KHÔNG phải ô ngày: file này import sang chương trình khác nên không để Excel đổi kiểu)
export const dmyText = (iso) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso || ''))
  return m ? `${m[3]}/${m[2]}/${m[1]}` : ''
}

// start_time / end_time từ DB có thể là 'HH:MM:SS' -> 'HH:MM'
const hhmm = (t) => (t ? String(t).slice(0, 5) : '')

// 'HH:MM' -> số ngày trong Excel (0.375 = 9:00) để ô là giờ thật, hiện 'h:mm'; rỗng thì để trống
export const toExcelTime = (t) => {
  const m = /^(\d{1,2}):(\d{2})/.exec(String(t || ''))
  return m ? (Number(m[1]) * 60 + Number(m[2])) / 1440 : null
}

// Tên giảng viên trên mẫu có tiền tố "GV. " (không thêm hai lần nếu tên đã có)
export const hostText = (name) => {
  const n = String(name || '').trim().replace(/^GV\.?\s+/i, '')
  return n ? `GV. ${n}` : ''
}

// rows: [{ date, start, end, room, className, lecturer, title, description }] (đã lọc, chưa cần sắp)
export const sortRoomRows = (rows) =>
  [...rows].sort((a, b) =>
    a.date.localeCompare(b.date) ||
    a.room.localeCompare(b.room, undefined, { numeric: true, sensitivity: 'base' }) ||
    hhmm(a.start).localeCompare(hhmm(b.start)) ||
    a.className.localeCompare(b.className))

export const roomReportFileName = (from, to, courseName = '') => {
  const course = String(courseName || '').trim()
  return `Room_Booking_${course ? `${course}_` : ''}${from.replaceAll('-', '')}_${to.replaceAll('-', '')}.xlsx`
}

// booker: { booker, phone, email } điền chung cho mọi dòng. -> Buffer (nội dung file .xlsx)
export const buildRoomReportWorkbook = async ({ rows, booker = {} }) => {
  const wb = new ExcelJS.Workbook()
  wb.creator = 'ISB'
  wb.created = new Date()
  const ws = wb.addWorksheet('Room booking')
  ws.columns = COLUMNS.map((c) => ({ width: c.width }))

  const HEAD = 1
  const head = ws.getRow(HEAD)
  COLUMNS.forEach((c, i) => {
    const cell = head.getCell(i + 1)
    cell.value = c.header
    cell.font = font({ bold: true })
    cell.alignment = { horizontal: 'left', vertical: 'middle' }
    cell.border = BORDER
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF3F3F3' } }
  })

  const email = String(booker.email || '').trim()
  sortRoomRows(rows).forEach((r, i) => {
    const row = ws.getRow(HEAD + 1 + i)
    const values = [
      r.room,
      dmyText(r.date), // ô văn bản dd/mm/yyyy
      toExcelTime(r.start),
      toExcelTime(r.end),
      String(booker.booker || '').trim(),
      String(booker.phone || '').trim(), // chuỗi để giữ số 0 đầu
      email ? { text: email, hyperlink: `mailto:${email}` } : '',
      hostText(r.lecturer),
      r.title,
      r.description,
    ]
    values.forEach((v, j) => {
      const cell = row.getCell(j + 1)
      cell.value = v
      cell.font = font(j === 6 && email ? { color: { argb: 'FF1155CC' }, underline: true } : {})
      cell.border = BORDER
      cell.alignment = { horizontal: COLUMNS[j].align, vertical: 'middle' }
    })
    row.getCell(2).numFmt = '@' // định dạng Text: Excel không tự đổi thành ngày
    row.getCell(3).numFmt = 'h:mm'
    row.getCell(4).numFmt = 'h:mm'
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
