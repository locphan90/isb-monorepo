// Repository: đọc file Excel EAP ngay trên trình duyệt (file > 4 MB, vượt giới hạn body của Vercel nếu gửi nguyên file)
// và gọi API import theo từng lô.
import { EAP_COLUMNS } from '~/data/schemas/eapStudentImport'

// Ô công thức lấy giá trị đã tính sẵn (result); ô lỗi -> null
const cellValue = (v) => {
  if (v === null || v === undefined || v instanceof Date || typeof v !== 'object') return v ?? null
  if (Array.isArray(v.richText)) return v.richText.map((p) => p.text).join('')
  if ('formula' in v || 'sharedFormula' in v) return cellValue(v.result)
  if (v.text !== undefined) return cellValue(v.text)
  return null
}

const headerKey = (v) => String(v ?? '').normalize('NFC').replace(/\s+/g, ' ').trim().toLowerCase()

export const eapStudentImportRepository = {
  // -> [{ row, mssv, lastName, ... }] ; thiếu cột -> Error
  async readFile(file) {
    const mod = await import('exceljs')
    const ExcelJS = mod.default ?? mod
    const wb = new ExcelJS.Workbook()
    await wb.xlsx.load(await file.arrayBuffer())
    const ws = wb.worksheets[0]
    if (!ws) throw new Error('The file has no worksheet.')

    const header = new Map()
    ws.getRow(1).eachCell((cell, col) => header.set(headerKey(cellValue(cell.value)), col))
    const missing = Object.values(EAP_COLUMNS).filter((name) => !header.has(headerKey(name)))
    if (missing.length) throw new Error(`Missing columns: ${missing.join(', ')}`)

    const rows = []
    ws.eachRow((line, r) => {
      if (r === 1) return
      const data = { row: r }
      for (const [key, name] of Object.entries(EAP_COLUMNS)) data[key] = cellValue(line.getCell(header.get(headerKey(name))).value)
      // Bỏ dòng trống (file có nhiều dòng chỉ chứa công thức)
      if ([data.mssv, data.lastName, data.firstName].some((v) => String(v ?? '').trim() !== '')) rows.push(data)
    })
    return rows
  },

  async importBatch(students) {
    return await $fetch('/api/students/import-eap', { method: 'POST', body: { students } })
  },
}
