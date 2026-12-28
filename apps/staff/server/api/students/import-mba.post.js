// Import lại sinh viên MBA từ file tbl_student (.xlsx) của hệ thống cũ (System > Test > Import MBA Student).
// multipart: file, apply ('1' = ghi; không có = chỉ xem trước). Chạy lại nhiều lần được (so theo MSSV).
// Cần quyền menu Test và domain MBA. Domain luôn là MBA.
import ExcelJS from 'exceljs'
import { mapLegacyMbaStudent, MBA_MANAGED_KEYS, MBA_IMPORT_REQUIRED_COLUMNS } from '~/data/transformers/mbaStudentImport'

const DOMAIN = 'MBA'
const MAX_BYTES = 4 * 1024 * 1024
const MAX_ROWS = 10000
const BATCH = 400

const bad = (code, status = 400) => createError({ statusCode: status, statusMessage: code })

const cellText = (v) => {
  if (v === null || v === undefined) return ''
  if (v instanceof Date) return v.toISOString().slice(0, 10)
  if (typeof v === 'object') {
    if (Array.isArray(v.richText)) return v.richText.map((p) => p.text).join('')
    if (v.hyperlink) return String(v.text ?? v.hyperlink)
    return 'result' in v ? cellText(v.result) : ''
  }
  return String(v)
}

const readRows = async (buffer) => {
  const wb = new ExcelJS.Workbook()
  try {
    await wb.xlsx.load(buffer)
  } catch {
    throw bad('INVALID: The file cannot be read as .xlsx.')
  }
  const ws = wb.worksheets[0]
  const headers = []
  ws?.getRow(1).eachCell((cell, i) => { headers[i] = cellText(cell.value).trim() })
  const missing = MBA_IMPORT_REQUIRED_COLUMNS.filter((c) => !headers.includes(c))
  if (missing.length) throw bad(`INVALID: Missing column(s): ${missing.join(', ')}.`)

  const rows = []
  ws.eachRow((row, n) => {
    if (n === 1) return
    const data = {}
    headers.forEach((h, i) => { if (h) data[h] = cellText(row.getCell(i).value) })
    if (Object.values(data).some((v) => v.trim())) rows.push({ row: n, data })
  })
  if (rows.length > MAX_ROWS) throw bad('INVALID: Too many rows.', 413)
  return rows
}

export default defineEventHandler(async (event) => {
  const { email } = await requireAdminAccess(event, 'test-page')
  await resolveSubjectDomain(event, email, DOMAIN)

  const parts = await readMultipartFormData(event)
  const file = parts?.find((p) => p.name === 'file' && p.filename)
  if (!file || !/\.xlsx$/i.test(file.filename)) throw bad('INVALID: Please choose an .xlsx file.')
  if (file.data.length > MAX_BYTES) throw bad('INVALID: The file is too large (max 4 MB).', 413)
  const apply = parts.find((p) => p.name === 'apply')?.data.toString() === '1'

  const rows = await readRows(file.data)
  const students = []
  const skipped = []
  const seen = new Set()
  for (const { row, data } of rows) {
    const { error, ...student } = mapLegacyMbaStudent(data)
    if (error) skipped.push({ mssv: student.mssv, reason: `Row ${row}: ${error}` })
    else if (seen.has(student.mssv)) skipped.push({ mssv: student.mssv, reason: `Row ${row}: repeated MSSV.` })
    else {
      seen.add(student.mssv)
      students.push(student)
    }
  }

  const result = {
    applied: apply, rows: rows.length, created: 0, updated: 0, unchanged: 0, removed: 0, testIgnored: 0, statusChanges: {}, skipped,
  }
  // Ghi theo lô để không quá thời gian; lỗi giữa chừng thì import lại cùng file là tiếp tục được
  for (let i = 0; i < students.length; i += BATCH) {
    const r = await rpcOrThrow(event, 'import_mba_students', {
      p_rows: students.slice(i, i + BATCH), p_managed: MBA_MANAGED_KEYS, p_user: email, p_dry_run: !apply,
    })
    for (const k of ['created', 'updated', 'unchanged', 'removed', 'testIgnored']) result[k] += r[k]
    for (const [k, v] of Object.entries(r.statusChanges)) result.statusChanges[k] = (result.statusChanges[k] ?? 0) + v
    result.skipped.push(...r.skipped)
  }
  return result
})
