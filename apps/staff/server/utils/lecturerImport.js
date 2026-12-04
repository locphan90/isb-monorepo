// Đọc file xuất từ bảng MBA_Lecturer (.xlsx / .csv) thành danh sách dòng { row, data }, data = object theo tên cột.
// Dòng 1 là tiêu đề (tên cột MBA_Lecturer). Dòng trống bị bỏ. Dùng exceljs (đã có sẵn trong dự án).
import { Readable } from 'node:stream'
import ExcelJS from 'exceljs'
import { LEGACY_REQUIRED_COLUMNS } from '~/data/transformers/lecturerImport'

const bad = (code, status = 400) => createError({ statusCode: status, statusMessage: code })

// Giá trị ô exceljs -> chuỗi: xử lý ô ngày, link, rich text, công thức
const cellText = (v) => {
  if (v === null || v === undefined) return null
  if (v instanceof Date) return v.toISOString().slice(0, 10)
  if (typeof v === 'object') {
    if (Array.isArray(v.richText)) return v.richText.map((p) => p.text).join('')
    if (v.hyperlink) return String(v.hyperlink)
    if ('result' in v) return cellText(v.result)
    if (v.text !== undefined) return cellText(v.text)
    return null // ô lỗi (#N/A...)
  }
  return String(v)
}

export const readLegacyLecturerRows = async (buffer, filename, maxRows) => {
  const wb = new ExcelJS.Workbook()
  try {
    // CSV: giữ nguyên chuỗi (map mặc định của exceljs đổi '0071002069412' thành số, mất số 0 đầu của số tài khoản / điện thoại)
    if (/\.csv$/i.test(filename)) await wb.csv.read(Readable.from([buffer]), { map: (value) => value })
    else await wb.xlsx.load(buffer)
  } catch {
    throw bad('FILE_UNREADABLE')
  }
  const ws = wb.worksheets[0]
  if (!ws) throw bad('FILE_UNREADABLE')

  // Tiêu đề: bỏ khoảng trắng thừa, so khớp không phân biệt hoa thường
  const header = new Map() // tên cột (thường) -> chỉ số cột
  ws.getRow(1).eachCell((cell, col) => {
    const name = cellText(cell.value)?.trim()
    if (name) header.set(name.toLowerCase(), col)
  })
  if (!LEGACY_REQUIRED_COLUMNS.every((c) => header.has(c.toLowerCase()))) throw bad('FILE_HEADER_INVALID')
  if (ws.rowCount - 1 > maxRows) throw bad('FILE_TOO_MANY_ROWS')

  const names = ['Lecturer', 'objLecturer', 'Contracts', 'Docs', 'GDoc', 'iStatus', 'BankAcct', 'TaxNo', 'PIT', 'BankName', 'IDNo']
  const rows = []
  for (let r = 2; r <= ws.rowCount; r++) {
    const data = {}
    let any = false
    for (const n of names) {
      const col = header.get(n.toLowerCase())
      const v = col ? cellText(ws.getRow(r).getCell(col).value) : null
      data[n] = v
      if (v !== null && v.trim() !== '') any = true
    }
    if (any) rows.push({ row: r, data })
  }
  return rows
}
