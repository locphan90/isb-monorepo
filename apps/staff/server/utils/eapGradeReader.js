// TẠM (demo dữ liệu cũ EAP): đọc file "EAP Score reports". Xóa cùng chức năng Admission > Import Grade.
// Mỗi sheet EAP1..EAP5 là một môn; dòng 1-2 = tiêu đề (hệ số tối đa như /5, /15), từ dòng 3 mỗi sinh viên một dòng.
// Cột B = Intake, C = Class (tên khóa), D = Student ID. Sheet ẩn / sheet khác tên bị bỏ qua.
// Điểm lấy theo VỊ TRÍ cột; tổng = A1 + A2 + ... (không lưu tổng). Cột "mid + final" không lấy để khỏi cộng hai lần.
import ExcelJS from 'exceljs'

const FIRST_ROW = 3
const EAP123 = { cols: ['G', 'H', 'I', 'J', 'K', 'O', 'T'], verdict: 'W', maxFallback: { O: 15, T: 25 } }
const SHEETS = {
  EAP1: EAP123,
  EAP2: EAP123,
  EAP3: EAP123,
  EAP4: { cols: ['K', 'P', 'R', 'S', 'T', 'U', 'V', 'W'], verdict: 'Y' },
  EAP5: { cols: ['K', 'P', 'R', 'S', 'T', 'U', 'V'], verdict: 'X' },
}
const bad = (code) => createError({ statusCode: 400, statusMessage: code })

// Ô công thức lấy kết quả Excel đã tính sẵn. Ô lỗi (#REF!...) trả { error } để không nhầm với ô trống.
const cellValue = (v) => {
  if (v === null || v === undefined) return null
  if (typeof v !== 'object') return v
  if (v.error) return v
  if (Array.isArray(v.richText)) return v.richText.map((p) => p.text).join('')
  if ('result' in v) return cellValue(v.result)
  if (v.text !== undefined) return cellValue(v.text)
  return null
}
// Ô công thức đọc qua cell.result: cell.value của exceljs làm rơi mất kết quả bằng 0
const raw = (cell) => cellValue(cell.type === ExcelJS.ValueType.Formula ? cell.result : cell.value)
const text = (cell) => {
  const v = raw(cell)
  return v && typeof v === 'object' ? String(v.error ?? '') : String(v ?? '').trim()
}
const round = (n) => Math.round(n * 100) / 100

// Hệ số tối đa ở cuối tiêu đề: "(/5)", "TOTAL\n/20"
const headerMax = (ws, col) => {
  const m = /\/\s*(\d+(?:\.\d+)?)\s*\)?\s*$/.exec(text(ws.getCell(`${col}2`)))
  return m ? Number(m[1]) : null
}

const readSheet = (ws, layout, classes, skipped, warnings) => {
  const max = layout.cols.map((c) => headerMax(ws, c) ?? layout.maxFallback?.[c] ?? null)
  // Chặn file bị chèn / bớt cột: tổng hệ số các cột phải đúng 100
  const isTemplate = /id/i.test(text(ws.getCell('D1')))
    && /verdict/i.test(text(ws.getCell(`${layout.verdict}1`)))
    && max.every((m) => m !== null)
    && max.reduce((a, b) => a + b, 0) === 100
  if (!isTemplate) throw bad(`SHEET_FORMAT_INVALID_${ws.name}`)
  const subject = `English For Academic Purpose ${ws.name.slice(3)}`

  for (let r = FIRST_ROW; r <= ws.rowCount; r++) {
    const line = ws.getRow(r)
    const mssv = text(line.getCell('D'))
    if (!mssv) continue
    const courseName = text(line.getCell('C'))
    const skip = (reason) => skipped.push({ sheet: ws.name, row: r, mssv, reason })
    if (!courseName || courseName.length > 60) { skip('Missing or invalid class.'); continue }
    if (!/^(?=.*\d)[A-Za-z0-9._-]{4,40}$/.test(mssv)) { skip('Invalid ID.'); continue }

    const scores = {}
    const objMax = {}
    let problem = ''
    layout.cols.forEach((col, i) => {
      const value = raw(line.getCell(col))
      if (value === null || String(value).trim() === '') return
      const n = Number(String(value).replace(',', '.'))
      // exceljs trả lỗi công thức dạng { error } hoặc chuỗi '#REF!'
      if (typeof value === 'object' || String(value).startsWith('#')) problem = `Formula error in column ${col} (${value.error ?? value}).`
      else if (!Number.isFinite(n) || n < 0) problem = `Column ${col} is not a score.`
      else {
        scores[`A${i + 1}`] = round(n)
        objMax[`A${i + 1}`] = max[i]
        if (n > max[i]) warnings.push({ sheet: ws.name, row: r, column: col, intake: text(line.getCell('B')) })
      }
    })
    // Thiếu một thành phần do lỗi công thức thì bỏ cả dòng: không lưu tổng thiếu
    if (problem) { skip(problem); continue }

    const verdict = text(line.getCell(layout.verdict)).toUpperCase()
    const grade = ['PASS', 'FAIL'].includes(verdict) ? verdict : ''
    if (!Object.keys(scores).length && !grade) { skip('No score.'); continue }

    const key = courseName.toLowerCase()
    if (!classes.has(key)) classes.set(key, { courseName, subject, rows: [], seen: new Set() })
    const klass = classes.get(key)
    if (klass.subject !== subject) { skip('Class name is used in two sheets.'); continue }
    if (klass.seen.has(mssv)) { skip('Repeated ID in this class.'); continue }
    klass.seen.add(mssv)
    klass.rows.push({ mssv, scores, max: objMax, ...(grade ? { grade } : {}) })
  }
}

export const readEapScoreReport = async (buffer) => {
  const wb = new ExcelJS.Workbook()
  try {
    await wb.xlsx.load(buffer)
  } catch {
    throw bad('FILE_UNREADABLE')
  }
  const sheets = wb.worksheets.filter((ws) => ws.state === 'visible' && SHEETS[ws.name.trim().toUpperCase()])
  if (!sheets.length) throw bad('FILE_FORMAT_INVALID')

  const classes = new Map()
  const skipped = []
  const warnings = []
  for (const ws of sheets) readSheet(ws, SHEETS[ws.name.trim().toUpperCase()], classes, skipped, warnings)
  if (!classes.size && !skipped.length) throw bad('FILE_NO_ROWS')
  return { classes: [...classes.values()].map(({ seen, ...c }) => c), skipped, warnings }
}
