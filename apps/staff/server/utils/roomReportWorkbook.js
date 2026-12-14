// Dựng file Excel "Room booking" (Course Schedule > Room booking report): mỗi dòng là một buổi học có phòng.
// Cột (theo mẫu đăng ký phòng): Room, Booking Date, From, To, Booker, Phone, Email, Host, Title, Description.
// Booker / Phone / Email do người xuất điền ở hộp thoại; Host = giảng viên; Title = ghi chú của buổi học (note);
// Description = số học viên của khóa. Sắp theo ngày, phòng, giờ bắt đầu.
import ExcelJS from 'exceljs'
import JSZip from 'jszip'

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

// 'YYYY-MM-DD' -> 'dd/mm/yyyy' (chuỗi)
export const dmyText = (iso) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso || ''))
  return m ? `${m[3]}/${m[2]}/${m[1]}` : ''
}

// start_time / end_time từ DB có thể là 'HH:MM:SS' -> 'HH:MM'
const hhmm = (t) => (t ? String(t).slice(0, 5) : '')

// 'HH:MM[:SS]' -> 'H:MM' (không số 0 đầu ở giờ, như mẫu: 9:00, 13:30); rỗng thì trả ''
export const timeText = (t) => {
  const m = /^(\d{1,2}):(\d{2})/.exec(String(t || ''))
  return m ? `${Number(m[1])}:${m[2]}` : ''
}

// Ba cột Booking Date, From, To là VĂN BẢN (định dạng Text) và có dấu ' kiểu Excel ("quote prefix"): ô hiển thị bình thường
// (10/01/2027, 9:00, 12:00) nhưng Excel / chương trình import coi là ô có dấu '. ExcelJS không có thuộc tính này nên sau khi
// dựng file ta thêm quotePrefix="1" vào các kiểu ô định dạng Text (numFmtId 49) trong xl/styles.xml; chỉ ba cột này dùng định dạng đó.
export const addQuotePrefixToTextCells = async (xlsxBuffer) => {
  const zip = await JSZip.loadAsync(xlsxBuffer)
  const styles = await zip.file('xl/styles.xml').async('string')
  const patched = styles.replace(/<cellXfs\b[\s\S]*?<\/cellXfs>/, (block) =>
    block.replace(/<xf\b([^>]*?)(\/?)>/g, (tag, attrs, selfClose) =>
      /\bnumFmtId="49"/.test(attrs) && !/\bquotePrefix=/.test(attrs) ? `<xf${attrs} quotePrefix="1"${selfClose}>` : tag))
  if (patched === styles) throw new Error('quotePrefix patch found no text-format cell style')
  zip.file('xl/styles.xml', patched)
  return await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' })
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
      dmyText(r.date),
      timeText(r.start),
      timeText(r.end),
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
    for (const col of [2, 3, 4]) row.getCell(col).numFmt = '@' // định dạng Text: Excel không tự đổi kiểu
  })

  ws.views = [{ state: 'frozen', ySplit: HEAD }]
  ws.autoFilter = { from: { row: HEAD, column: 1 }, to: { row: HEAD, column: COLUMNS.length } }
  ws.pageSetup = {
    paperSize: 9, orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0,
    printTitlesRow: `${HEAD}:${HEAD}`,
    margins: { left: 0.5, right: 0.5, top: 0.6, bottom: 0.6, header: 0.3, footer: 0.3 },
  }
  return await addQuotePrefixToTextCells(Buffer.from(await wb.xlsx.writeBuffer()))
}
