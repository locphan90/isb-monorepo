// Sửa giá trị ô của một file .xlsx có sẵn bằng cách chỉnh trực tiếp XML của sheet, KHÔNG nạp / ghi lại cả workbook.
// Lý do: nạp rồi ghi bằng exceljs làm hỏng hình trong mẫu (ví dụ hình mờ "PSO" của thư Offer bị mất phần cắt và độ trong suốt).
// Cách này chỉ đụng tới các ô được yêu cầu; định dạng, ô gộp, công thức khác, hình, khổ giấy... giữ nguyên từng byte.
//
//   const out = await patchXlsx(buffer, {
//     sheets: { P1: { A4: 'To: ...', C19: 396000000, G6: { date: '2026-12-03' }, E27: null, E35: { formula: 'E33', result: '' } } },
//     styleFrom: { P1: { F19: 'E19' } },   // (tùy chọn) ô chưa có định dạng lấy định dạng của ô khác cùng sheet
//   })
//
// Giá trị ô: chuỗi -> văn bản; số -> số; null / undefined -> để trống (giữ định dạng ô); { date: 'YYYY-MM-DD' } -> ngày;
//            { formula, result } -> công thức kèm giá trị tạm (Excel tính lại khi mở file, xem fullCalcOnLoad).
import JSZip from 'jszip'

const escapeXml = (s) =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
// Ký tự điều khiển không hợp lệ trong XML (trừ tab, xuống dòng) bị bỏ
const cleanText = (s) => String(s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '')

const colToNumber = (col) => [...col].reduce((n, ch) => n * 26 + (ch.charCodeAt(0) - 64), 0)
const parseRef = (ref) => {
  const m = /^([A-Z]{1,3})(\d{1,7})$/.exec(ref)
  if (!m) throw new Error(`Invalid cell reference: ${ref}`)
  return { col: m[1], colNum: colToNumber(m[1]), row: Number(m[2]) }
}

// Số ngày kể từ 1899-12-30 (cách Excel đánh số ngày)
const dateSerial = (iso) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(iso ?? ''))) return null
  const [y, m, d] = iso.split('-').map(Number)
  const ms = Date.UTC(y, m - 1, d)
  if (new Date(ms).getUTCDate() !== d) return null
  return Math.round((ms - Date.UTC(1899, 11, 30)) / 86400000)
}

// Nội dung bên trong thẻ <c> + thuộc tính t tương ứng
const cellContent = (value) => {
  if (value && typeof value === 'object' && 'date' in value) {
    const serial = dateSerial(value.date)
    return serial === null ? { t: null, inner: '' } : { t: null, inner: `<v>${serial}</v>` }
  }
  if (value && typeof value === 'object' && 'formula' in value) {
    const f = `<f>${escapeXml(cleanText(value.formula))}</f>`
    const r = value.result
    if (typeof r === 'number' && Number.isFinite(r)) return { t: null, inner: `${f}<v>${r}</v>` }
    return { t: 'str', inner: `${f}<v>${escapeXml(cleanText(r ?? ''))}</v>` }
  }
  if (typeof value === 'number') return Number.isFinite(value) ? { t: null, inner: `<v>${value}</v>` } : { t: null, inner: '' }
  if (value === null || value === undefined || value === '') return { t: null, inner: '' }
  return { t: 'inlineStr', inner: `<is><t xml:space="preserve">${escapeXml(cleanText(value))}</t></is>` }
}

const CELL_RE = (ref) => new RegExp(`<c r="${ref}"((?:\\s+[A-Za-z:]+="[^"]*")*)\\s*(?:/>|>[\\s\\S]*?</c>)`)
const styleOf = (xml, ref) => (CELL_RE(ref).exec(xml)?.[1] ?? '').match(/\ss="(\d+)"/)?.[1] ?? null

// Ghi một ô vào XML của sheet; trả XML mới
const setCell = (xml, ref, value, borrowStyleRef) => {
  const { colNum, row } = parseRef(ref)
  const existing = CELL_RE(ref).exec(xml)
  const style = existing ? (existing[1].match(/\ss="(\d+)"/)?.[1] ?? null) : null
  const s = style ?? (borrowStyleRef ? styleOf(xml, borrowStyleRef) : null)
  const { t, inner } = cellContent(value)
  const attrs = `r="${ref}"${s !== null ? ` s="${s}"` : ''}${t ? ` t="${t}"` : ''}`
  const cell = inner ? `<c ${attrs}>${inner}</c>` : `<c ${attrs}/>`

  if (existing) return xml.replace(existing[0], () => cell)

  // Ô chưa có: chèn vào đúng vị trí cột trong dòng; dòng chưa có thì tạo dòng đúng vị trí
  const rowRe = new RegExp(`<row r="${row}"((?:\\s+[A-Za-z:]+="[^"]*")*)\\s*(?:/>|>([\\s\\S]*?)</row>)`)
  const rm = rowRe.exec(xml)
  if (!rm) {
    const newRow = `<row r="${row}">${cell}</row>`
    const rows = [...xml.matchAll(/<row r="(\d+)"/g)]
    const next = rows.find((m) => Number(m[1]) > row)
    if (next) return xml.slice(0, next.index) + newRow + xml.slice(next.index)
    return xml.replace('</sheetData>', () => `${newRow}</sheetData>`)
  }
  const inside = rm[2] ?? ''
  const cells = [...inside.matchAll(/<c r="([A-Z]+)\d+"/g)]
  const after = cells.find((m) => colToNumber(m[1]) > colNum)
  const newInside = after ? inside.slice(0, after.index) + cell + inside.slice(after.index) : inside + cell
  return xml.replace(rm[0], () => `<row r="${row}"${rm[1] ?? ''}>${newInside}</row>`)
}

// Tên sheet -> đường dẫn file XML trong zip (qua workbook.xml và workbook.xml.rels)
const sheetPaths = async (zip) => {
  const wb = await zip.file('xl/workbook.xml').async('string')
  const rels = await zip.file('xl/_rels/workbook.xml.rels').async('string')
  const relTarget = Object.fromEntries(
    [...rels.matchAll(/<Relationship\b[^>]*>/g)].map((m) => [m[0].match(/\bId="([^"]+)"/)?.[1], m[0].match(/\bTarget="([^"]+)"/)?.[1]])
  )
  const out = {}
  for (const m of wb.matchAll(/<sheet\b[^>]*>/g)) {
    const name = m[0].match(/\bname="([^"]+)"/)?.[1]
    const rid = m[0].match(/\br:id="([^"]+)"/)?.[1]
    const target = relTarget[rid]
    if (name && target) out[name.replace(/&amp;/g, '&')] = `xl/${target.replace(/^\/?(xl\/)?/, '')}`
  }
  return out
}

export const patchXlsx = async (buffer, { sheets = {}, styleFrom = {}, fullCalcOnLoad = true } = {}) => {
  const zip = await JSZip.loadAsync(buffer)
  const paths = await sheetPaths(zip)

  for (const [sheetName, cells] of Object.entries(sheets)) {
    const path = paths[sheetName]
    const file = path && zip.file(path)
    if (!file) throw new Error(`Sheet not found in template: ${sheetName}`)
    let xml = await file.async('string')
    for (const [ref, value] of Object.entries(cells)) {
      xml = setCell(xml, ref, value, styleFrom[sheetName]?.[ref])
    }
    zip.file(path, xml)
  }

  // Ép Excel tính lại mọi công thức khi mở file (giá trị tạm trong file có thể cũ)
  if (fullCalcOnLoad) {
    let wb = await zip.file('xl/workbook.xml').async('string')
    if (/<calcPr\b[^>]*\/>/.test(wb)) {
      wb = wb.replace(/<calcPr\b([^>]*?)\/>/, (m, a) => (/fullCalcOnLoad=/.test(a) ? m : `<calcPr${a} fullCalcOnLoad="1"/>`))
    } else if (/<\/workbook>/.test(wb)) {
      wb = wb.replace('</workbook>', '<calcPr fullCalcOnLoad="1"/></workbook>')
    }
    zip.file('xl/workbook.xml', wb)
  }

  return await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' })
}
