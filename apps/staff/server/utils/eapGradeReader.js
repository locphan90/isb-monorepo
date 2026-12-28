// TẠM (demo dữ liệu cũ EAP): đọc file Score Report. Xóa cùng chức năng Admission > Import Grade.
// B1 = tên lớp, A2 = "SUBJECT: ...", dòng 4-5 = tiêu đề, từ dòng 6 mỗi sinh viên một dòng (cột B = ID).
// Điểm lấy theo VỊ TRÍ cột: I = A1, N = A2, A3 = tổng cột P..U; Grade = cột W (PASS / FAIL). A1 + A2 + A3 = cột V.
import ExcelJS from 'exceljs'

const FIRST_ROW = 6
const bad = (code) => createError({ statusCode: 400, statusMessage: code })

// Ô công thức lấy kết quả Excel đã tính sẵn; ô lỗi / chưa tính -> null
const cellValue = (v) => {
  if (v === null || v === undefined) return null
  if (typeof v !== 'object') return v
  if (Array.isArray(v.richText)) return v.richText.map((p) => p.text).join('')
  if ('result' in v) return cellValue(v.result)
  if (v.text !== undefined) return cellValue(v.text)
  return null
}
// Ô công thức đọc qua cell.result: cell.value của exceljs làm rơi mất kết quả bằng 0
const text = (cell) => String(cellValue(cell.type === ExcelJS.ValueType.Formula ? cell.result : cell.value) ?? '').trim()

// Số >= 0 (làm tròn 2 số lẻ) hoặc null nếu ô trống / không phải số
const score = (cell) => {
  const s = text(cell).replace(',', '.')
  const n = Number(s)
  return s !== '' && Number.isFinite(n) && n >= 0 ? Math.round(n * 100) / 100 : null
}

export const readEapScoreReport = async (buffer) => {
  const wb = new ExcelJS.Workbook()
  try {
    await wb.xlsx.load(buffer)
  } catch {
    throw bad('FILE_UNREADABLE')
  }
  const ws = wb.worksheets[0]
  if (!ws) throw bad('FILE_UNREADABLE')

  // Kiểm tra đúng mẫu trước khi đọc theo vị trí cột
  const courseName = text(ws.getCell('B1'))
  const isTemplate = text(ws.getCell('B4')).toUpperCase() === 'ID'
    && ['I5', 'N5', 'V4'].every((a) => /total/i.test(text(ws.getCell(a))))
    && /verdict/i.test(text(ws.getCell('W4')))
  if (!courseName || courseName.length > 60 || !isTemplate) throw bad('FILE_FORMAT_INVALID')
  const subject = text(ws.getCell('A2')).replace(/^subject\s*:\s*/i, '')

  const rows = []
  const skipped = []
  const seen = new Set()
  for (let r = FIRST_ROW; r <= ws.rowCount; r++) {
    const line = ws.getRow(r)
    const mssv = text(line.getCell('B'))
    if (!mssv) continue
    if (!/^(?=.*\d)[A-Za-z0-9._-]{4,40}$/.test(mssv) || seen.has(mssv)) {
      skipped.push({ row: r, mssv, reason: seen.has(mssv) ? 'Repeated ID.' : 'Invalid ID.' })
      continue
    }
    const a1 = score(line.getCell('I'))
    const a2 = score(line.getCell('N'))
    // A3 = tổng các ô có điểm từ P đến U (cả 6 ô trống thì không có A3)
    const others = ['P', 'Q', 'R', 'S', 'T', 'U'].map((c) => score(line.getCell(c))).filter((n) => n !== null)
    const a3 = others.length ? Math.round(others.reduce((sum, n) => sum + n, 0) * 100) / 100 : null
    const verdict = text(line.getCell('W')).toUpperCase()
    const grade = ['PASS', 'FAIL'].includes(verdict) ? verdict : ''
    if (a1 === null && a2 === null && a3 === null && !grade) {
      skipped.push({ row: r, mssv, reason: 'No score.' })
      continue
    }
    seen.add(mssv)
    rows.push({
      mssv,
      ...(a1 !== null ? { a1 } : {}),
      ...(a2 !== null ? { a2 } : {}),
      ...(a3 !== null ? { a3 } : {}),
      ...(grade ? { grade } : {}),
    })
  }
  if (!rows.length) throw bad('FILE_NO_ROWS')
  if (rows.length > 2000) throw bad('FILE_TOO_MANY_ROWS')
  return { courseName, subject, rows, skipped }
}
