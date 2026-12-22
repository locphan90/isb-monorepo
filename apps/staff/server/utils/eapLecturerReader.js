// Đọc mọi sheet có cột "Họ và tên" của file giảng viên EAP / GUP (.xlsx).
import ExcelJS from 'exceljs'
import { EAP_LECTURER_COLUMNS } from '~/data/transformers/eapLecturerImport'

const bad = (code) => createError({ statusCode: 400, statusMessage: code })

// Giữ nguyên kiểu số / ngày để hàm chuẩn hóa xử lý
const cellValue = (v) => {
  if (v === null || v === undefined || v instanceof Date || typeof v !== 'object') return v ?? null
  if (Array.isArray(v.richText)) return v.richText.map((p) => p.text).join('')
  if ('formula' in v || 'sharedFormula' in v) return cellValue(v.result)
  if (v.text !== undefined) return cellValue(v.text)
  return null
}
const headerKey = (v) => String(v ?? '').normalize('NFC').replace(/\s+/g, ' ').trim().replace(/\s*:$/, '').toLowerCase()

export const readEapLecturerRows = async (buffer, maxRows) => {
  const wb = new ExcelJS.Workbook()
  try { await wb.xlsx.load(buffer) } catch { throw bad('FILE_UNREADABLE') }

  const rows = []
  for (const ws of wb.worksheets) {
    const header = new Map()
    ws.getRow(1).eachCell((cell, col) => header.set(headerKey(cellValue(cell.value)), col))
    if (!header.has(headerKey(EAP_LECTURER_COLUMNS.name))) continue
    ws.eachRow((line, r) => {
      if (r === 1) return
      const data = { sheet: ws.name, row: r }
      for (const [key, name] of Object.entries(EAP_LECTURER_COLUMNS)) {
        const col = header.get(headerKey(name))
        data[key] = col ? cellValue(line.getCell(col).value) : null
      }
      if (String(data.name ?? '').trim()) rows.push(data)
    })
  }
  if (!rows.length) throw bad('FILE_HEADER_INVALID')
  if (rows.length > maxRows) throw bad('FILE_TOO_MANY_ROWS')
  return rows
}
